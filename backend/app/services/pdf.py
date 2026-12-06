from io import BytesIO

from pypdf import PdfReader


def extract_pdf_text(file_bytes: bytes) -> str:
    reader = PdfReader(BytesIO(file_bytes))
    pages = [page.extract_text() or "" for page in reader.pages]
    return "\n".join(pages).strip()


class PdfTooManyPagesError(ValueError):
    """Raised when a PDF exceeds the page cap, before any text is extracted.

    Issue #23: the old code extracted the whole PDF first and checked
    the page count afterwards, paying the full parse cost for a file
    that was going to be rejected anyway.
    """


def extract_pdf_text_and_page_count(file_bytes: bytes, max_pages: int | None = None) -> tuple[str, int, int]:
    """Return (text, total_pages, pages_with_text).

    Issue #21: a scanned / image-only page yields no text, so the count
    of pages that actually had extractable text is the coverage signal
    - a PDF with 1 text page out of 200 must not look like any other
    document with a tiny chunk count.
    Issue #23: when max_pages is given, the page count is checked from
    the reader before any page is parsed.
    """
    reader = PdfReader(BytesIO(file_bytes))
    total_pages = len(reader.pages)
    if max_pages is not None and total_pages > max_pages:
        raise PdfTooManyPagesError(f"PDF has {total_pages} pages, maximum is {max_pages}.")
    pages = [page.extract_text() or "" for page in reader.pages]
    pages_with_text = sum(1 for page in pages if page.strip())
    return "\n".join(pages).strip(), total_pages, pages_with_text


def extract_text_file(file_bytes: bytes) -> str:
    return file_bytes.decode("utf-8", errors="replace").strip()


def extract_docx_text(file_bytes: bytes) -> str:
    """Minimal DOCX text extraction using only stdlib (zip + xml)."""
    import xml.etree.ElementTree as ET
    import zipfile

    with zipfile.ZipFile(BytesIO(file_bytes)) as archive:
        xml_text = archive.read("word/document.xml")
    root = ET.fromstring(xml_text)
    namespace = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    paragraphs = []
    for paragraph in root.findall(".//w:p", namespace):
        texts = [node.text or "" for node in paragraph.findall(".//w:t", namespace)]
        paragraphs.append("".join(texts))
    return "\n".join(paragraphs).strip()
