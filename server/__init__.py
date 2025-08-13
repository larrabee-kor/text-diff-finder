"""
Text Diff Backend Module
A FastAPI-based text comparison service with Git-style diff visualization
"""

__version__ = "2.0.0"
__author__ = "Text Diff Contributors"

from .main import app
from .diff_engine import TextDiffEngine
from .models import (
    TextInput,
    DiffLine,
    DiffResult,
    ComparisonResponse,
    CollapsedSection,
    DiffType
)

__all__ = [
    "app",
    "TextDiffEngine",
    "TextInput",
    "DiffLine",
    "DiffResult",
    "ComparisonResponse",
    "CollapsedSection",
    "DiffType"
]