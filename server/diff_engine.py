"""
Text Comparison Engine
Advanced text difference analysis using Python's difflib
"""
import difflib
from typing import List, Tuple, Dict, Any
from .models import DiffLine, DiffResult, CollapsedSection, DiffType, DiffStatistics


class TextDiffEngine:
    """Engine for comparing texts and generating diff information"""
    
    def __init__(self):
        self.differ = difflib.unified_diff
        self.sequence_matcher = difflib.SequenceMatcher
        self.MIN_COLLAPSE_LINES = 6  # Minimum lines for collapse (same as GitHub)
        self.CONTEXT_LINES = 3  # Context lines to show around collapsed sections
    
    def compare_texts(self, original: str, compared: str, comparison_index: int = 0) -> DiffResult:
        """
        Compare two texts and analyze differences
        
        Args:
            original: Baseline text
            compared: Text to compare against baseline
            comparison_index: Index of comparison
            
        Returns:
            DiffResult: Comparison result with diff information
        """
        original_lines = original.splitlines()
        compared_lines = compared.splitlines()
        
        diff_lines = self._analyze_differences(original_lines, compared_lines)
        collapsed_sections = self._create_collapsed_sections(diff_lines)
        
        # Calculate statistics
        statistics = self._calculate_statistics(diff_lines)
        
        return DiffResult(
            original_text=original,
            compared_text=compared,
            diff_lines=diff_lines,
            comparison_index=comparison_index,
            collapsed_sections=collapsed_sections,
            statistics=statistics
        )
    
    def _analyze_differences(self, original_lines: List[str], compared_lines: List[str]) -> List[DiffLine]:
        """
        Analyze line-by-line differences and create DiffLine list
        
        Args:
            original_lines: Lines from baseline text
            compared_lines: Lines from compared text
            
        Returns:
            List[DiffLine]: Diff information for each line
        """
        diff_lines = []
        
        # Use difflib.SequenceMatcher for detailed comparison
        matcher = self.sequence_matcher(None, original_lines, compared_lines)
        opcodes = matcher.get_opcodes()
        
        for tag, i1, i2, j1, j2 in opcodes:
            if tag == 'equal':
                # Identical lines
                for i, line_idx in enumerate(range(i1, i2)):
                    diff_lines.append(DiffLine(
                        line_num_original=line_idx + 1,
                        line_num_compared=j1 + i + 1,
                        content=original_lines[line_idx],
                        diff_type=DiffType.UNCHANGED,
                        original_content=original_lines[line_idx],
                        compared_content=original_lines[line_idx]
                    ))
            
            elif tag == 'delete':
                # Deleted lines
                for line_idx in range(i1, i2):
                    diff_lines.append(DiffLine(
                        line_num_original=line_idx + 1,
                        line_num_compared=None,
                        content=f"- {original_lines[line_idx]}",
                        diff_type=DiffType.REMOVED,
                        original_content=original_lines[line_idx],
                        compared_content=""
                    ))
            
            elif tag == 'insert':
                # Added lines
                for line_idx in range(j1, j2):
                    diff_lines.append(DiffLine(
                        line_num_original=None,
                        line_num_compared=line_idx + 1,
                        content=f"+ {compared_lines[line_idx]}",
                        diff_type=DiffType.ADDED,
                        original_content="",
                        compared_content=compared_lines[line_idx]
                    ))
            
            elif tag == 'replace':
                # Modified lines
                original_block = original_lines[i1:i2]
                compared_block = compared_lines[j1:j2]
                
                # Detailed line-by-line analysis
                self._process_replaced_block(
                    original_block, compared_block, 
                    i1, j1, diff_lines
                )
        
        return diff_lines
    
    def _process_replaced_block(self, original_block: List[str], compared_block: List[str], 
                               original_start: int, compared_start: int, 
                               diff_lines: List[DiffLine]) -> None:
        """
        Process replaced blocks for fine-grained difference analysis
        
        Args:
            original_block: Original block of lines
            compared_block: Compared block of lines
            original_start: Starting line number in original
            compared_start: Starting line number in compared
            diff_lines: List to store results
        """
        max_lines = max(len(original_block), len(compared_block))
        
        for i in range(max_lines):
            original_line = original_block[i] if i < len(original_block) else None
            compared_line = compared_block[i] if i < len(compared_block) else None
            
            if original_line is not None and compared_line is not None:
                # Lines are different
                if original_line != compared_line:
                    # Word-level difference analysis
                    word_diff = self._get_word_level_diff(original_line, compared_line)
                    diff_lines.append(DiffLine(
                        line_num_original=original_start + i + 1,
                        line_num_compared=compared_start + i + 1,
                        content=word_diff,
                        diff_type=DiffType.MODIFIED,
                        original_content=original_line,
                        compared_content=compared_line
                    ))
                else:
                    # Identical line
                    diff_lines.append(DiffLine(
                        line_num_original=original_start + i + 1,
                        line_num_compared=compared_start + i + 1,
                        content=original_line,
                        diff_type=DiffType.UNCHANGED,
                        original_content=original_line,
                        compared_content=compared_line
                    ))
            
            elif original_line is not None:
                # Line only in original (deleted)
                diff_lines.append(DiffLine(
                    line_num_original=original_start + i + 1,
                    line_num_compared=None,
                    content=f"- {original_line}",
                    diff_type='removed',
                    original_content=original_line,
                    compared_content=""
                ))
            
            elif compared_line is not None:
                # Line only in compared (added)
                diff_lines.append(DiffLine(
                    line_num_original=None,
                    line_num_compared=compared_start + i + 1,
                    content=f"+ {compared_line}",
                    diff_type='added',
                    original_content="",
                    compared_content=compared_line
                ))
    
    def _get_word_level_diff(self, original: str, compared: str) -> str:
        """
        Analyze word-level differences and create visual representation
        
        Args:
            original: Original line
            compared: Compared line
            
        Returns:
            str: String with difference markers
        """
        original_words = original.split()
        compared_words = compared.split()
        
        matcher = self.sequence_matcher(None, original_words, compared_words)
        opcodes = matcher.get_opcodes()
        
        result_parts = []
        
        for tag, i1, i2, j1, j2 in opcodes:
            if tag == 'equal':
                result_parts.append(' '.join(original_words[i1:i2]))
            elif tag == 'delete':
                deleted_words = ' '.join(original_words[i1:i2])
                result_parts.append(f"[-{deleted_words}-]")
            elif tag == 'insert':
                inserted_words = ' '.join(compared_words[j1:j2])
                result_parts.append(f"[+{inserted_words}+]")
            elif tag == 'replace':
                deleted_words = ' '.join(original_words[i1:i2])
                inserted_words = ' '.join(compared_words[j1:j2])
                result_parts.append(f"[-{deleted_words}-][+{inserted_words}+]")
        
        return ' '.join(result_parts)
    
    def _calculate_statistics(self, diff_lines: List[DiffLine]) -> DiffStatistics:
        """
        Calculate statistics from diff lines
        
        Args:
            diff_lines: List of diff lines
            
        Returns:
            DiffStatistics: Statistics for the comparison
        """
        stats = {
            'total_lines': len(diff_lines),
            'added_lines': 0,
            'removed_lines': 0,
            'modified_lines': 0,
            'unchanged_lines': 0
        }
        
        for line in diff_lines:
            if line.diff_type == DiffType.ADDED:
                stats['added_lines'] += 1
            elif line.diff_type == DiffType.REMOVED:
                stats['removed_lines'] += 1
            elif line.diff_type == DiffType.MODIFIED:
                stats['modified_lines'] += 1
            elif line.diff_type == DiffType.UNCHANGED:
                stats['unchanged_lines'] += 1
        
        return DiffStatistics(**stats)
    
    def compare_multiple_texts(self, texts: List[str]) -> List[DiffResult]:
        """
        Compare first text against all other texts
        
        Args:
            texts: List of texts (first is baseline)
            
        Returns:
            List[DiffResult]: Comparison results for each text
        """
        if len(texts) < 2:
            raise ValueError("At least 2 texts are required for comparison")
        
        original_text = texts[0]
        results = []
        
        for i, compared_text in enumerate(texts[1:], 1):
            result = self.compare_texts(original_text, compared_text, i - 1)
            results.append(result)
        
        return results
    
    def get_statistics(self, diff_result: DiffResult) -> Dict[str, Any]:
        """
        Generate statistics from comparison results
        
        Args:
            diff_result: Comparison result
            
        Returns:
            Dict[str, Any]: Statistical information
        """
        stats = {
            'unchanged_lines': 0,
            'added_lines': 0,
            'removed_lines': 0,
            'modified_lines': 0,
            'total_lines': len(diff_result.diff_lines)
        }
        
        for line in diff_result.diff_lines:
            if line.diff_type == DiffType.UNCHANGED:
                stats['unchanged_lines'] += 1
            elif line.diff_type == DiffType.ADDED:
                stats['added_lines'] += 1
            elif line.diff_type == DiffType.REMOVED:
                stats['removed_lines'] += 1
            elif line.diff_type == DiffType.MODIFIED:
                stats['modified_lines'] += 1
        
        # Calculate change percentage
        if stats['total_lines'] > 0:
            stats['change_percentage'] = round(
                ((stats['added_lines'] + stats['removed_lines'] + stats['modified_lines']) 
                 / stats['total_lines']) * 100, 2
            )
        else:
            stats['change_percentage'] = 0.0
        
        return stats
    
    def _create_collapsed_sections(self, diff_lines: List[DiffLine]) -> List[CollapsedSection]:
        """
        Analyze consecutive unchanged lines to create collapsible sections (GitHub style)
        
        Args:
            diff_lines: List of diff lines
            
        Returns:
            List[CollapsedSection]: Collapsible sections
        """
        collapsed_sections = []
        current_unchanged_block = []
        current_start_line = None
        
        # GitHub style: minimum collapse condition = collapsible lines + surrounding context
        min_total_lines = self.MIN_COLLAPSE_LINES + (2 * self.CONTEXT_LINES)
        
        for i, line in enumerate(diff_lines):
            if line.diff_type == DiffType.UNCHANGED:
                if current_start_line is None:
                    current_start_line = i
                current_unchanged_block.append(i)
            else:
                # Found non-unchanged line
                self._process_unchanged_block(
                    current_unchanged_block, current_start_line, 
                    min_total_lines, collapsed_sections, i == len(diff_lines) - 1
                )
                
                # Reset
                current_unchanged_block = []
                current_start_line = None
        
        # Process remaining unchanged block at the end
        if current_unchanged_block:
            self._process_unchanged_block(
                current_unchanged_block, current_start_line, 
                min_total_lines, collapsed_sections, True
            )
        
        return collapsed_sections
    
    def _process_unchanged_block(self, unchanged_block: List[int], start_line: int, 
                                min_total_lines: int, collapsed_sections: List[CollapsedSection],
                                is_last_block: bool) -> None:
        """
        Process unchanged blocks and convert to collapsed sections
        
        Args:
            unchanged_block: List of line indices in the unchanged block
            start_line: Starting line index
            min_total_lines: Minimum lines required for collapse
            collapsed_sections: List to store collapsed sections
            is_last_block: Whether this is the last block
        """
        if not unchanged_block or len(unchanged_block) < min_total_lines:
            return
            
        block_length = len(unchanged_block)
        
        # Calculate actual lines to be collapsed (excluding context)
        hidden_lines = block_length - (2 * self.CONTEXT_LINES)
        
        # Create collapsed section
        collapsed_section = CollapsedSection(
            start_line=start_line,
            end_line=unchanged_block[-1],
            total_lines=block_length,
            context_before=self.CONTEXT_LINES,
            context_after=self.CONTEXT_LINES
        )
        collapsed_sections.append(collapsed_section)