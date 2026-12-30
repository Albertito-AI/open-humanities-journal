from hashlib import sha256
import importlib.util
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from pypdf import PdfWriter
from pypdf.generic import (NameObject, DictionaryObject, TextStringObject,
                           DecodedStreamObject, ArrayObject, NumberObject)

spec = importlib.util.spec_from_file_location('asset_audit', Path(__file__).resolve().parents[1] / 'scripts/audit_public_assets.py')
audit = importlib.util.module_from_spec(spec)
spec.loader.exec_module(audit)

class PublicAssetSecurity(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.addCleanup(self.tmp.cleanup)
        trusted = patch.dict(os.environ, THQ_TRUSTED_PDF_SHA256='')
        trusted.start()
        self.addCleanup(trusted.stop)

    def pdf(self, modify=lambda w: None):
        writer = PdfWriter()
        writer.add_blank_page(width=595, height=842)
        modify(writer)
        path = self.root / 'paper.pdf'
        writer.write(path)
        os.environ['THQ_TRUSTED_PDF_SHA256'] = sha256(path.read_bytes()).hexdigest()
        return path

    def test_new_or_changed_bytes_are_rejected_before_parsing(self):
        path = self.pdf()
        path.write_bytes(path.read_bytes() + b'\n')
        with patch.object(audit, 'PdfReader') as reader:
            with self.assertRaisesRegex(ValueError, 'unapproved PDF'):
                audit.audit_file(path)
            reader.assert_not_called()

    def test_normal_pdf_is_accepted(self):
        audit.audit_file(self.pdf())

    def content_pdf(self, data, nested_form=False):
        def modify(w):
            stream = DecodedStreamObject()
            stream.set_data(data)
            if nested_form:
                for name in ['/Inner', '/Outer']:
                    stream.update({
                        NameObject('/Type'): NameObject('/XObject'),
                        NameObject('/Subtype'): NameObject('/Form'),
                        NameObject('/BBox'): ArrayObject([NumberObject(n) for n in [0, 0, 595, 842]]),
                    })
                    resources = DictionaryObject({NameObject('/XObject'): DictionaryObject({NameObject(name): w._add_object(stream)})})
                    stream = DecodedStreamObject()
                    stream.set_data((name + ' Do').encode())
                    stream[NameObject('/Resources')] = resources
                w.pages[0][NameObject('/Resources')] = resources
            w.pages[0][NameObject('/Contents')] = w._add_object(stream)
        return self.pdf(modify)

    def test_unescaped_tag_parentheses_in_nested_form_rejected(self):
        data = b'/Abstract#20Heading#20(WW)<</MCID 5>>BDC EMC'
        with self.assertRaisesRegex(ValueError, 'BDC'):
            audit.audit_file(self.content_pdf(data, nested_form=True))

    def test_escaped_tag_parentheses_in_nested_form_accepted(self):
        data = b'/Abstract#20Heading#20#28WW#29<</MCID 5>>BDC EMC'
        audit.audit_file(self.content_pdf(data, nested_form=True))

    def test_page_marked_content_operand_types_and_balance(self):
        for data in [b'(Span) BMC EMC', b'/Span 7 BDC EMC', b'EMC',
                     b'/Span BMC', b'/Span BMC 1 EMC']:
            with self.subTest(data=data), self.assertRaises(ValueError):
                audit.audit_file(self.content_pdf(data))
        audit.audit_file(self.content_pdf(b'/Span BMC /Span <</MCID 0>> BDC EMC EMC'))

    def test_marked_content_may_span_page_content_streams(self):
        def modify(w):
            streams = ArrayObject()
            for data in [b'/Span BMC', b'EMC']:
                stream = DecodedStreamObject()
                stream.set_data(data)
                streams.append(w._add_object(stream))
            w.pages[0][NameObject('/Contents')] = streams
        audit.audit_file(self.pdf(modify))

    def test_image_and_font_streams_are_not_parsed_as_drawing_operators(self):
        def modify(w):
            for name, subtype in [('/ImageData', '/Image'), ('/FontData', '/Type1C')]:
                stream = DecodedStreamObject()
                stream.set_data(b'(binary data) BMC')
                stream[NameObject('/Subtype')] = NameObject(subtype)
                w.root_object[NameObject(name)] = w._add_object(stream)
        audit.audit_file(self.pdf(modify))

    def test_javascript_is_rejected(self):
        with self.assertRaises(ValueError):
            audit.audit_file(self.pdf(lambda w: w.root_object.update({NameObject('/OpenAction'): DictionaryObject({NameObject('/S'): NameObject('/JavaScript'), NameObject('/JS'): TextStringObject('fixture')})})))

    def test_embedded_attachment_is_rejected(self):
        with self.assertRaises(ValueError):
            audit.audit_file(self.pdf(lambda w: w.add_attachment('fixture.txt', b'benign test fixture')))

    def test_credentials_label_does_not_authorise_an_attachment(self):
        with self.assertRaisesRegex(ValueError, 'active content|unsupported interactive'):
            audit.audit_file(self.pdf(lambda w: w.add_attachment('Content Credentials', b'fixture')))

    def test_modified_issue_cannot_reuse_the_provenance_exception(self):
        issue = (Path(__file__).resolve().parents[1] / 'public/issues/2026-number-1'
                 / 'THQ_2026_Number_1_Final_ISSN_3100-3141.pdf')
        changed = self.root / issue.name
        changed.write_bytes(issue.read_bytes() + b'\n')
        with self.assertRaisesRegex(ValueError, 'unapproved PDF'):
            audit.audit_file(changed)
        # Re-run with the precise fixture approved to test the independent
        # content-policy check for a tampered provenance record.
        os.environ['THQ_TRUSTED_PDF_SHA256'] = sha256(changed.read_bytes()).hexdigest()
        with self.assertRaisesRegex(ValueError, 'active content|unsupported interactive'):
            audit.audit_file(changed)

    def test_encrypted_pdf_is_rejected(self):
        with self.assertRaises(ValueError):
            audit.audit_file(self.pdf(lambda w: w.encrypt('test-fixture-only')))

    def test_nested_launch_action_is_rejected(self):
        def modify(w):
            w.root_object[NameObject('/TestNested')] = w._add_object(DictionaryObject({NameObject('/S'): NameObject('/Launch')}))
        with self.assertRaises(ValueError):
            audit.audit_file(self.pdf(modify))

    def test_hyperlinks_preserved_and_unsafe_protocols_rejected(self):
        for value in ['https://doi.org/10.1234/example', 'https://thehumanquestionjournal.com/', 'mailto:editor@thehumanquestionjournal.com']:
            audit.safe_link(value)
        for value in ['javascript:alert(1)', 'file:///tmp/file', 'data:text/html,test', 'https://example.org/\n', 'https://user:password@example.org']:
            with self.assertRaises(ValueError): audit.safe_link(value)

    def test_svg_script_event_and_external_content_rejected(self):
        path = self.root / 'logo.svg'
        for body in ['<script>fixture</script>', '<rect onclick="fixture"/>', '<use href="https://example.org/logo.svg"/>', '<foreignObject/>']:
            path.write_text('<svg xmlns="http://www.w3.org/2000/svg">'+body+'</svg>')
            with self.assertRaises(ValueError): audit.audit_file(path)
        path.write_text('<svg xmlns="http://www.w3.org/2000/svg"><rect width="20" height="10"/></svg>')
        audit.audit_file(path)

    def test_editable_downloads_rejected(self):
        path = self.root / 'guide.docx'; path.write_bytes(b'fixture')
        with self.assertRaises(ValueError): audit.audit_file(path)

    def test_svg_processing_and_reference_rules(self):
        path = self.root / 'logo.svg'
        for source in [
            '<!DOCTYPE svg><svg/>',
            '<?xml-stylesheet href="theme.css"?><svg/>',
            '<svg xmlns="urn:other"/>',
            '<svg xml:base="https://example.org/"><use href="#figure"/></svg>',
            '<svg><path fill="url(#paint) url(https://example.org/colour)"/></svg>',
        ]:
            for encoding in ('utf-8', 'utf-16'):
                with self.subTest(source=source, encoding=encoding), self.assertRaises(ValueError):
                    path.write_bytes(source.encode(encoding))
                    audit.audit_file(path)
        path.write_text('<svg><path fill="url(#paint)"/><use href="#figure"/></svg>')
        audit.audit_file(path)

    def test_empty_missing_and_non_directory_roots_fail(self):
        with self.assertRaisesRegex(ValueError, 'no files'):
            audit.audit_tree(self.root)
        with self.assertRaises(FileNotFoundError):
            audit.audit_tree(self.root / 'missing')
        with self.assertRaisesRegex(ValueError, 'directory'):
            audit.audit_tree(self.pdf())

    def test_all_nested_files_are_inspected_and_read_errors_propagate(self):
        subdir = self.root / 'icons'
        subdir.mkdir()
        (subdir / 'mark.svg').write_text('<svg/>')
        self.pdf()
        self.assertEqual(audit.audit_tree(self.root), 2)
        with patch.object(Path, 'iterdir', side_effect=PermissionError):
            with self.assertRaises(PermissionError):
                audit.audit_tree(self.root)

    def test_symlinked_tree_and_nested_directory_fail(self):
        (self.root / 'icons').mkdir()
        link = self.root / 'linked'
        try:
            link.symlink_to(self.root / 'icons', target_is_directory=True)
        except OSError:
            self.skipTest('Directory symlinks unavailable')
        for root in (link, self.root):
            with self.subTest(root=root), self.assertRaises(ValueError):
                audit.audit_tree(root)
