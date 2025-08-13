"""
Pydantic Models
Request/Response data structures for the Text Diff API
"""
from pydantic import BaseModel, Field
from typing import List, Optional
from enum import Enum


class DiffType(str, Enum):
    """Enumeration for diff types"""
    ADDED = "added"
    REMOVED = "removed"
    MODIFIED = "modified"
    UNCHANGED = "unchanged"


class TextInput(BaseModel):
    """Text input model for comparison requests"""
    texts: List[str] = Field(
        ...,
        min_items=2,
        max_items=10,
        description="List of texts to compare (first is baseline, others are compared against it)"
    )
    
    class Config:
        json_schema_extra = {
            "example": {
                "texts": [
                    "First text\nThis is the baseline text.",
                    "Second text\nThis is the text to compare.",
                    "Third text\nAnother text for comparison."
                ]
            }
        }


class DiffLine(BaseModel):
    """Diff information for each line"""
    line_num_original: Optional[int] = Field(
        None, description="Line number in original text"
    )
    line_num_compared: Optional[int] = Field(
        None, description="Line number in compared text"
    )
    content: str = Field(..., description="Line content with diff markers")
    diff_type: DiffType = Field(..., description="Type of difference")
    original_content: Optional[str] = Field(
        None, description="Original content for split view"
    )
    compared_content: Optional[str] = Field(
        None, description="Compared content for split view"
    )
    
    class Config:
        json_schema_extra = {
            "example": {
                "line_num_original": 1,
                "line_num_compared": 1,
                "content": "This is a modified line.",
                "diff_type": "modified"
            }
        }


class CollapsedSection(BaseModel):
    """Information about collapsed sections in the diff view"""
    start_line: int = Field(..., description="Start line number of collapsed section")
    end_line: int = Field(..., description="End line number of collapsed section")
    total_lines: int = Field(..., description="Total number of lines collapsed")
    context_before: int = Field(
        default=3, description="Number of context lines shown before collapse"
    )
    context_after: int = Field(
        default=3, description="Number of context lines shown after collapse"
    )
    
    class Config:
        json_schema_extra = {
            "example": {
                "start_line": 5,
                "end_line": 25,
                "total_lines": 21,
                "context_before": 3,
                "context_after": 3
            }
        }


class DiffStatistics(BaseModel):
    """Statistics for diff comparison"""
    total_lines: int = Field(..., description="Total number of lines")
    added_lines: int = Field(..., description="Number of added lines")
    removed_lines: int = Field(..., description="Number of removed lines")
    modified_lines: int = Field(..., description="Number of modified lines")
    unchanged_lines: int = Field(..., description="Number of unchanged lines")


class DiffResult(BaseModel):
    """Comparison result between two texts"""
    original_text: str = Field(..., description="Original baseline text")
    compared_text: str = Field(..., description="Text being compared")
    diff_lines: List[DiffLine] = Field(..., description="Line-by-line diff information")
    comparison_index: int = Field(..., description="Index of comparison (0-based)")
    collapsed_sections: List[CollapsedSection] = Field(
        default_factory=list, description="Sections that can be collapsed"
    )
    statistics: Optional["DiffStatistics"] = Field(
        None, description="Statistics for the comparison"
    )
    
    class Config:
        json_schema_extra = {
            "example": {
                "original_text": "First text\nThis is the baseline text.",
                "compared_text": "Second text\nThis is the text to compare.",
                "diff_lines": [
                    {
                        "line_num_original": 1,
                        "line_num_compared": 1,
                        "content": "First text -> Second text",
                        "diff_type": "modified"
                    }
                ],
                "comparison_index": 0
            }
        }


class ComparisonResponse(BaseModel):
    """Response model for text comparison results"""
    comparisons: List[DiffResult] = Field(
        ..., description="List of comparison results"
    )
    total_comparisons: int = Field(
        ..., description="Total number of comparisons performed"
    )
    
    class Config:
        json_schema_extra = {
            "example": {
                "comparisons": [
                    {
                        "original_text": "Baseline text",
                        "compared_text": "Compared text 1",
                        "diff_lines": [],
                        "comparison_index": 0
                    }
                ],
                "total_comparisons": 1
            }
        }


class ErrorResponse(BaseModel):
    """Error response model"""
    error: str = Field(..., description="Error type or code")
    detail: Optional[str] = Field(None, description="Detailed error message")
    
    class Config:
        json_schema_extra = {
            "example": {
                "error": "Invalid input",
                "detail": "At least 2 texts are required for comparison"
            }
        }