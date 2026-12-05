import re


def _clean_text(text: str) -> str:
    text = text.replace("\x00", " ")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _split_paragraphs(text: str) -> list[str]:
    paragraphs = [part.strip() for part in re.split(r"\n\s*\n", text) if part.strip()]
    if len(paragraphs) > 1:
        return paragraphs
    return [part.strip() for part in re.split(r"(?<=[.!?])\s+", text) if part.strip()]


def _find_cut(unit: str, start: int, end: int) -> int:
    """Best cut position in (start, end] for an oversized unit.

    Prefers the last sentence end or newline in the window, so tables
    split at row boundaries and paragraphs at sentence ends; falls back
    to the last word boundary. A cut is only used if it keeps at least
    half the window, so one short sentence at the start cannot produce
    a sliver chunk. Returns end when a single sentence fills the whole
    window - then a mid-sentence cut is unavoidable.
    """
    window = unit[start:end]
    min_keep = max(1, (end - start) // 2)
    candidates = [match.end() for match in re.finditer(r"[.!?][\"')\]]*(?=\s|$)", window)]
    newline = window.rfind("\n")
    if newline > 0:
        candidates.append(newline + 1)
    for cut in sorted(candidates, reverse=True):
        if cut >= min_keep:
            return start + cut
    space = window.rfind(" ")
    if space >= min_keep:
        return start + space
    return end


def chunk_text(text: str, chunk_size: int = 1100, overlap: int = 160) -> list[str]:
    """Create semantic-ish chunks without slicing through every sentence.

    The old implementation flattened all whitespace and cut by character count.
    That made retrieval brittle because headings, paragraphs, and neighboring
    sentences lost structure. This keeps paragraph boundaries where possible and
    adds measured overlap for continuity.
    """
    cleaned = _clean_text(text)
    if not cleaned:
        return []

    units = _split_paragraphs(cleaned)
    chunks: list[str] = []
    current: list[str] = []
    current_len = 0

    for unit in units:
        if len(unit) > chunk_size:
            if current:
                chunks.append("\n\n".join(current).strip())
                current = []
                current_len = 0
            start = 0
            while start < len(unit):
                end = min(start + chunk_size, len(unit))
                # The final piece takes everything; only earlier cuts
                # backtrack to a sentence end, newline or word boundary.
                cut = end if end >= len(unit) else _find_cut(unit, start, end)
                part = unit[start:cut].strip()
                if part:
                    chunks.append(part)
                if end >= len(unit):
                    break
                # Overlap, snapped forward to the next sentence end or
                # newline inside the overlap, else the next word boundary
                # - so the next chunk never starts mid-sentence, mid-row
                # or mid-word.
                start = max(start + 1, cut - overlap)
                if start < cut:
                    window = unit[start:cut]
                    term = next((m.end() for m in re.finditer(r"[.!?][\"')\]]*(?=\s|$)", window)), None)
                    newline = window.find("\n")
                    snaps = [s for s in (term, newline + 1 if newline != -1 else None) if s is not None]
                    if snaps:
                        start += min(snaps)
                    elif not unit[start].isspace():
                        space = unit.find(" ", start, cut)
                        start = space + 1 if space != -1 else cut
            continue

        projected = current_len + len(unit) + (2 if current else 0)
        if current and projected > chunk_size:
            chunks.append("\n\n".join(current).strip())
            joined = " ".join(current)
            cut_at = max(0, len(joined) - overlap)
            carry = joined[cut_at:].strip()
            if cut_at > 0 and cut_at < len(joined) and not joined[cut_at - 1].isspace() and not joined[cut_at].isspace():
                # The overlap starts mid-word: drop the partial first word.
                first_space = carry.find(" ")
                carry = carry[first_space + 1:].strip() if first_space > 0 else ""
            current = [carry, unit] if carry else [unit]
            current_len = sum(len(item) for item in current) + 2 * (len(current) - 1)
        else:
            current.append(unit)
            current_len = projected

    if current:
        chunks.append("\n\n".join(current).strip())

    seen: set[str] = set()
    deduped: list[str] = []
    for chunk in chunks:
        normalized = " ".join(chunk.lower().split())
        if len(normalized) < 20 or normalized in seen:
            continue
        seen.add(normalized)
        deduped.append(chunk)
    return deduped
