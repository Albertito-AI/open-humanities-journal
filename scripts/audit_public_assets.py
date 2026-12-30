"""Reject active PDF/SVG content and malformed PDF marked-content syntax.

This is not a malware scanner. Parse locally without rendering or fetching links.
Run each file in a bounded
child process so a malformed document cannot indefinitely block CI.
"""
from pathlib import Path
import argparse
import os
from hashlib import sha256
from io import BytesIO
import re
import stat
import subprocess
import sys
import xml.etree.ElementTree as ET
from urllib.parse import urlsplit
import pypdf
from pypdf import PdfReader
from pypdf.generic import (IndirectObject, DictionaryObject, ArrayObject,
                           ContentStream, NameObject, StreamObject)

MAX_BYTES = 100 * 1024 * 1024
FORBIDDEN_KEYS = {'/JS', '/JavaScript', '/AA', '/OpenAction', '/AcroForm', '/XFA',
                  '/EmbeddedFiles', '/EF', '/RichMediaContent', '/RichMediaSettings',
                  '/Collection', '/3DD', '/RichMedia', '/Launch'}
FORBIDDEN_TYPES = {'/EmbeddedFile', '/RichMedia', '/3D', '/Movie', '/Sound', '/Screen', '/FileAttachment'}
SAFE_SVG = {'svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline',
            'polygon', 'text', 'tspan', 'title', 'desc', 'defs', 'linearGradient',
            'radialGradient', 'stop', 'clipPath', 'mask', 'symbol', 'use'}

def safe_link(value):
    value = str(value)
    if any(ord(c) < 32 or ord(c) == 127 for c in value):
        raise ValueError('control character in a link')
    parsed = urlsplit(value)
    if parsed.scheme.lower() not in {'https', 'http', 'mailto'}:
        raise ValueError('unsafe link protocol')
    if parsed.scheme.lower() in {'https', 'http'} and (not parsed.hostname or parsed.username or parsed.password):
        raise ValueError('invalid or credential-bearing link')

def audit_marked_content(stream, reader):
    """Check tagged drawing syntax without interpreting image or font bytes."""
    nesting = 0
    for operands, operator in ContentStream(stream, reader).operations:
        if operator == b'BMC':
            if len(operands) != 1 or not isinstance(operands[0], NameObject):
                raise ValueError('invalid PDF BMC tag operands')
            nesting += 1
        elif operator == b'BDC':
            if (len(operands) != 2 or not isinstance(operands[0], NameObject)
                    or not isinstance(operands[1], (NameObject, DictionaryObject))):
                raise ValueError('invalid PDF BDC tag/property operands')
            nesting += 1
        elif operator == b'EMC':
            if operands or nesting == 0:
                raise ValueError('unbalanced PDF marked content or invalid EMC operands')
            nesting -= 1
    if nesting:
        raise ValueError('unclosed PDF marked content')

# The editor's December issue carries one C2PA provenance record. Pin both
# the publication and its decoded manifest. No general trust in labels, file
# extensions, signatures, or other attachments is implied.
ISSUE_SHA256 = 'c9dce8313bea278ab03570dfcdb324102420588985afe91fd7940e284ffea66f'
MANIFEST_SHA256 = '97a2e98ca1db61d5454d6e4499a85192a7edcdeffa0a0d565f0272d9507f7e0e'

def reviewed_provenance(reader, data):
    if sha256(data).hexdigest() != ISSUE_SHA256:
        return {}
    names = reader.root_object['/Names']
    label, ref = names['/EmbeddedFiles']['/Names']
    spec = ref.get_object()
    stream = spec['/EF']['/F']
    if (label != 'Content Credentials' or spec.get('/AFRelationship') != '/C2PA_Manifest'
            or stream.get('/Type') != '/EmbeddedFile' or stream.get('/Subtype') != '/application/c2pa'
            or sha256(stream.get_data()).hexdigest() != MANIFEST_SHA256):
        raise ValueError('unexpected issue provenance record')
    # Permit only the named properties of these three exact objects. Continue
    # traversing their children and applying all other active-content checks.
    return {id(names): '/EmbeddedFiles', id(spec): '/EF', id(stream): '/EmbeddedFile'}

# Temporary input restriction for GHSA-rvrg-hgq3-7xhv. The public baseline
# at 484c57906b29217745c6c19a23c1c5d23c71813b contains twenty PDF paths
# and nineteen distinct byte sequences, including two identical style files.
# A matching digest permits inspection. All content checks still apply.
BASELINE_PDFS = frozenset({
    ISSUE_SHA256,
    '10cbe80b5e174c695d62a9921b5aad30d13fecdbf896ddad27faec01698926c0',  # THQ_2026_ed1_Article_1.pdf
    'b8f98ccf2cf279197d04f3f108602479c584e9739942449bc0627260cc250685',  # THQ_2026_ed1_Article_2.pdf
    '8a74ee08ce94fc773658bd39eef48d6a118d938461970779873dbdaca1eab734',  # THQ_2026_ed1_Article_3.pdf
    'c8dd2528d291a897f68b502e16feced326cc980d5e92b7741e74149291f887ab',  # THQ_2026_ed1_Article_4_corrected_20261113.pdf
    '194ed0bb2cfabd0ade1465ecbcfe3967abdf9411f5f3fba1a43684ed232049ca',  # THQ_2026_ed1_Article_5.pdf
    '3beb92483b027d23149e384e57a0a68c0255b14d6f407dbe397d321fe36786af',  # THQ_Academy_Student_Workbook.pdf
    'b03ceeb78fc8c48094f5af1450a6b60b049b007401b94c6a16d7c908df7204cb',  # THQ_Second_Issue_Call_for_Papers.pdf
    'ea445c2b5e9673cd5befab5b63fd45281bb06c66eb59b888bd13d463d93fb72c',  # THQ_Student_Editor_Workshop.pdf
    '2d36716cb86f5ff3d1e474ccf15c9f0cb170031d111c3fa00e3373a7e029e6d3',  # THQ_Vision_and_Funding_White_Paper.pdf
    'a05d32e114848536c66a928bf4b1b040cab61afe56fcdb627ddfa8bcb6fe6d13',  # The_Human_Question_Access_Rights_and_Privacy_Policy.pdf
    '7939aa70feb1394c9271e5992c41e2124dd6eb0df2938cdb8a43734ee065708e',  # The_Human_Question_Author_Declaration_and_Publication_Agreement.pdf
    'e29144c03a7b66551025ab34e5168af93985b27e6ba8f891b308c3826d6b2eb9',  # The_Human_Question_Author_Instructions.pdf
    '2c956fe79206305b12ddb07cca2387590c30454c549a3c6cfe09d4c51115d172',  # The_Human_Question_Editorial_Handbook.pdf
    '612ebe19c4de171c985d85c2ee71855a84e6373e6472a5f1ec2e59d4ca161e78',  # The_Human_Question_Editorial_and_Peer_Review_Policy.pdf
    '34a087a18ff7a801779b747cfa52b9591b490fff2ea44caa27a6781a2833b36c',  # The_Human_Question_House_Style_Preview.pdf
    '3b523db2fd8f6f05247540ea41f5db72b79bf878eb85d8e37b5716323739ad04',  # The_Human_Question_Publication_Ethics_Policy.pdf
    '90085a0ab9ce9c474fd5f5a7aa2ac3e87c9943fe01295da3852d07f27f135170',  # The_Human_Question_Publication_Style_Guide.pdf
    '4ef357ff300efaefa1fea8de23b22731cec526c62116ba79829491278e10b15b',  # The_Human_Question_Reviewer_Guide_and_Report_Form.pdf
})


def audit_pdf(path):
    with path.open('rb') as source:
        data = source.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise ValueError('asset exceeds 100 MB')
    digest = sha256(data).hexdigest()
    if digest not in BASELINE_PDFS and digest != os.environ.get('THQ_TRUSTED_PDF_SHA256'):
        raise ValueError('unapproved PDF refused before parsing, see the repository security guidance')
    if pypdf.__version__ != '7.4.2':
        raise ValueError('install the reviewed PDF audit requirement')
    pypdf.overwrite_configuration(jbig2dec_binary=None)
    if pypdf.get_configuration().jbig2dec_binary is not None:
        raise ValueError('external decoder suppression could not be verified')
    reader = PdfReader(BytesIO(data), strict=True)
    if reader.is_encrypted:
        raise ValueError('encrypted PDFs cannot be inspected')
    provenance = reviewed_provenance(reader, data)
    seen, stack, count = set(), [(reader.trailer, 0)], 0
    while stack:
        obj, depth = stack.pop()
        count += 1
        if count > 200000 or depth > 150:
            raise ValueError('PDF inspection complexity limit exceeded')
        if isinstance(obj, IndirectObject):
            key = (obj.idnum, obj.generation)
            if key in seen:
                continue
            seen.add(key)
            stack.append((obj.get_object(), depth + 1))
        elif isinstance(obj, DictionaryObject):
            allowed = provenance.get(id(obj))
            if FORBIDDEN_KEYS.intersection(obj.keys()) - {allowed}:
                raise ValueError('active content, embedded files or interactive forms in PDF')
            if ((str(obj.get('/Type', '')) in FORBIDDEN_TYPES and allowed != '/EmbeddedFile')
                    or str(obj.get('/Subtype', '')) in FORBIDDEN_TYPES):
                raise ValueError('unsupported interactive PDF object')
            # /S also occurs in structural dictionaries; treat it as an action
            # only when its value names an action, or /Type explicitly says so.
            action = str(obj.get('/S', ''))
            if action in {'/JavaScript', '/Launch', '/GoToR', '/GoToE', '/SubmitForm', '/ImportData',
                          '/Rendition', '/Movie', '/Sound', '/Named', '/SetOCGState', '/Hide', '/ResetForm'}:
                raise ValueError('unsafe PDF action')
            if str(obj.get('/Type', '')) == '/Action' and action not in {'/URI', '/GoTo'}:
                raise ValueError('unrecognised PDF action')
            if '/URI' in obj:
                safe_link(obj['/URI'])
            if isinstance(obj, StreamObject) and obj.get('/Subtype') == '/Form':
                audit_marked_content(obj, reader)
            stack.extend((value, depth + 1) for value in obj.values())
        elif isinstance(obj, ArrayObject):
            stack.extend((value, depth + 1) for value in obj)
    if not reader.pages:
        raise ValueError('PDF has no pages')
    for page in reader.pages:
        if '/Contents' in page:
            # A page's stream array is one logical stream; tags may span entries.
            audit_marked_content(page['/Contents'], reader)

class StaticSVGBuilder(ET.TreeBuilder):
    """Apply XML policy after decoding, including UTF-16 documents."""

    def doctype(self, name, pubid, system):
        raise ValueError('SVG document types/entities are prohibited')

    def pi(self, target, text):
        raise ValueError('SVG processing instructions are prohibited')


def audit_svg(path):
    root = ET.fromstring(path.read_bytes(), parser=ET.XMLParser(target=StaticSVGBuilder()))
    namespace = '{http://www.w3.org/2000/svg}'
    if root.tag not in {'svg', namespace + 'svg'}:
        raise ValueError('expected an SVG root')
    for node in root.iter():
        if node.tag.removeprefix(namespace) not in SAFE_SVG:
            raise ValueError('unsupported or active SVG element')
        for name, value in node.attrib.items():
            if name == '{http://www.w3.org/XML/1998/namespace}base':
                raise ValueError('SVG base URLs are prohibited')
            name = name.rsplit('}', 1)[-1].lower()
            if name.startswith('on') or name == 'style':
                raise ValueError('SVG event handlers and inline CSS are prohibited')
            if name in {'href', 'src'} and not value.startswith('#'):
                raise ValueError('SVG external references are prohibited')
            if 'url(' in value.lower() and not re.fullmatch(r'url\(#[\w.:-]+\)', value):
                raise ValueError('SVG external paint reference is prohibited')

def audit_file(path):
    if path.is_symlink() or not path.is_file():
        raise ValueError('asset must be a regular non-symlink file')
    if path.stat().st_size > MAX_BYTES:
        raise ValueError('asset exceeds 100 MB')
    suffix = path.suffix.lower()
    if suffix == '.pdf':
        audit_pdf(path)
    elif suffix == '.svg':
        audit_svg(path)
    elif suffix in {'.docx', '.doc', '.docm', '.zip', '.html', '.js', '.css'}:
        raise ValueError('editable, archived or executable public asset prohibited')

def audit_tree(root):
    """Inspect a complete asset tree or fail, including on directory read errors."""
    if not stat.S_ISDIR(root.lstat().st_mode):
        raise ValueError('expected a non-symlink asset directory')
    pending = [root]
    count = 0
    while pending:
        for path in sorted(pending.pop().iterdir()):
            mode = path.lstat().st_mode
            if stat.S_ISDIR(mode):
                pending.append(path)
            elif stat.S_ISREG(mode):
                subprocess.run([sys.executable, '-I', __file__, '--single', '--', str(path)],
                               check=True, timeout=20, stdout=subprocess.DEVNULL)
                count += 1
            else:
                raise ValueError('symbolic links and special files are prohibited')
    if not count:
        raise ValueError('asset directory contains no files')
    return count


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('path', type=Path)
    parser.add_argument('--single', action='store_true')
    args = parser.parse_args()
    if args.single:
        if os.name == 'posix':
            import resource
            for kind, maximum in ((resource.RLIMIT_AS, 512 * 1024**2),
                                  (resource.RLIMIT_CPU, 15),
                                  (resource.RLIMIT_CORE, 0)):
                inherited = resource.getrlimit(kind)
                cap = min([maximum, *(v for v in inherited if v != resource.RLIM_INFINITY)])
                resource.setrlimit(kind, (cap, cap))
                if resource.getrlimit(kind) != (cap, cap):
                    raise ValueError('asset worker limits could not be verified')
        audit_file(args.path)
        return
    count = audit_tree(args.path)
    print(f'Inspected {count} public files; PDF/SVG active-content checks passed.')

if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print(f'Public asset security check failed: {error}', file=sys.stderr)
        sys.exit(1)
