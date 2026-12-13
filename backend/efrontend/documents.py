"""Product document (downloads) helpers."""

import re

_BROCHURE = re.compile(r"brochure|catalog|catalogue|leaflet|flyer", re.I)
_MANUAL = re.compile(r"manual|user guide", re.I)
_QUICK = re.compile(r"quick ?start|installation guide|install guide", re.I)
_CERT = re.compile(r"certificat|declaration|\bce\b|\bfcc\b|\brohs\b", re.I)
_DATASHEET = re.compile(r"data ?sheet|spec ?sheet|specification", re.I)


def guess_document_type(name, url=""):
    """The document type a file's name (or link) suggests; 'Other' when it says nothing."""
    text = f"{name or ''} {str(url or '').rsplit('/', 1)[-1]}"
    for pattern, doc_type in ((_BROCHURE, "Brochure"), (_QUICK, "Quick Start Guide"), (_MANUAL, "User Manual"),
                              (_CERT, "Certificate"), (_DATASHEET, "Datasheet")):
        if pattern.search(text):
            return doc_type
    return "Other"


def keep_one_datasheet(docs):
    """A product has one main datasheet (the page's "Datasheet" button). Keep the first one marked
    Datasheet and give the others the type their name suggests (never a second Datasheet)."""
    seen = False
    out = []
    for doc in docs:
        if isinstance(doc, dict) and doc.get("type") == "Datasheet":
            if seen:
                new_type = guess_document_type(doc.get("name") or doc.get("title"), doc.get("url"))
                doc = {**doc, "type": "Other" if new_type == "Datasheet" else new_type}
            seen = True
        out.append(doc)
    return out
