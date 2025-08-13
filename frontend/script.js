/**
 * Text Diff Finder - Frontend JavaScript
 * Client application for text difference analysis tool
 */

class TextDiffFinderApp {
    constructor() {
        this.textInputCount = 2; // Default 2 (baseline + comparison 1)
        this.maxInputs = 10;
        this.currentView = 'unified';
        this.showUnchanged = true;
        this.currentTab = 0;
        this.comparisonResults = [];
        this.memos = []; // Store memos for each text
        this.collapsedState = {}; // Manage collapsed section states {tabIndex: {sectionIndex: boolean}}
        
        this.initializeEventListeners();
    }

    /**
     * Initialize event listeners
     */
    initializeEventListeners() {
        // Button events
        document.getElementById('add-text-btn').addEventListener('click', () => this.addTextInput());
        document.getElementById('compare-btn').addEventListener('click', () => this.compareTexts());
        
        // View option events
        document.querySelectorAll('[data-view]').forEach(btn => {
            btn.addEventListener('click', (e) => this.changeView(e.target.dataset.view));
        });
        
        // Filter option events
        document.getElementById('show-unchanged').addEventListener('change', (e) => {
            this.showUnchanged = e.target.checked;
            this.renderCurrentComparison();
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
        
        // Modal events
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModal();
            }
        });
    }

    /**
     * Add text input field
     */
    addTextInput() {
        if (this.textInputCount >= this.maxInputs) {
            this.showError(`Maximum ${this.maxInputs} texts can be compared.`);
            return;
        }

        const container = document.getElementById('text-inputs');
        const newIndex = this.textInputCount;
        
        const textInputDiv = document.createElement('div');
        textInputDiv.className = 'text-input-container';
        textInputDiv.dataset.index = newIndex;
        
        textInputDiv.innerHTML = `
            <div class="input-header">
                <div class="header-left">
                    <label class="input-label">
                        <i class="fas fa-file-alt"></i> Comparison Text #${newIndex}
                    </label>
                </div>
                <div class="header-right">
                    <div class="memo-inline">
                        <label class="memo-inline-label">
                            <i class="fas fa-sticky-note"></i> Memo:
                        </label>
                        <input 
                            type="text"
                            class="memo-inline-input" 
                            placeholder="Add memo..."
                        />
                    </div>
                    <button class="btn-remove" onclick="removeTextInput(${newIndex})">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
            <div class="input-content">
                <textarea 
                    class="text-input" 
                    placeholder="Enter text to compare..."
                    rows="8"
                ></textarea>
            </div>
        `;
        
        container.appendChild(textInputDiv);
        this.textInputCount++;
        
        // Focus on newly added text area
        textInputDiv.querySelector('.text-input').focus();
    }

    /**
     * Remove text input field
     */
    removeTextInput(index) {
        if (this.textInputCount <= 2) {
            this.showError('At least 2 texts are required.');
            return;
        }

        const element = document.querySelector(`.text-input-container[data-index="${index}"]`);
        if (element) {
            element.remove();
            this.textInputCount--;
            this.updateInputLabels();
        }
    }

    /**
     * Update input field labels
     */
    updateInputLabels() {
        const containers = document.querySelectorAll('.text-input-container');
        containers.forEach((container, idx) => {
            const label = container.querySelector('.input-label');
            const removeBtn = container.querySelector('.btn-remove');
            
            if (idx === 0) {
                label.innerHTML = `
                    <i class="fas fa-file-alt"></i> Baseline Text
                    <span class="label-badge">Original</span>
                `;
            } else {
                label.innerHTML = `
                    <i class="fas fa-file-alt"></i> Comparison Text #${idx}
                `;
            }
            
            // Update remove button
            if (removeBtn) {
                removeBtn.setAttribute('onclick', `removeTextInput(${idx})`);
            }
            
            container.dataset.index = idx;
        });
    }

    /**
     * Execute text comparison
     */
    async compareTexts() {
        const textInputs = document.querySelectorAll('.text-input');
        const texts = Array.from(textInputs).map(input => input.value);
        const memoInputs = document.querySelectorAll('.memo-inline-input');
        this.memos = Array.from(memoInputs).map(input => input.value);
        
        // Input validation
        if (texts.length < 2) {
            this.showError('At least 2 texts are required.');
            return;
        }
        
        const emptyIndex = texts.findIndex(text => text.trim() === '');
        if (emptyIndex !== -1) {
            this.showError(`Text #${emptyIndex + 1} is empty.`);
            return;
        }
        
        this.setLoading(true);
        
        try {
            const response = await fetch('http://localhost:8000/api/compare', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ texts })
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || `Server error: ${response.status}`);
            }
            
            const data = await response.json();
            this.comparisonResults = data.comparisons;
            this.currentTab = 0;
            this.renderResults();
            
        } catch (error) {
            console.error('Comparison error:', error);
            this.showError(`Error during comparison: ${error.message}`);
        } finally {
            this.setLoading(false);
        }
    }

    /**
     * Render results
     */
    renderResults() {
        const resultsSection = document.getElementById('results-section');
        resultsSection.classList.remove('hidden');
        
        this.renderTabs();
        this.renderCurrentComparison();
        
        // Scroll to results section
        resultsSection.scrollIntoView({ behavior: 'smooth' });
    }

    /**
     * Render tabs
     */
    renderTabs() {
        const tabsContainer = document.getElementById('comparison-tabs');
        tabsContainer.innerHTML = '';
        
        this.comparisonResults.forEach((result, index) => {
            const tab = document.createElement('button');
            tab.className = `tab-button ${index === this.currentTab ? 'active' : ''}`;
            
            // Display memo in tab if available
            const comparedMemo = this.memos[index + 1] || '';
            const tabText = comparedMemo 
                ? `Baseline vs ${comparedMemo || `Comparison #${index + 1}`}`
                : `Baseline vs Comparison #${index + 1}`;
            
            tab.textContent = tabText;
            tab.onclick = () => this.switchTab(index);
            
            tabsContainer.appendChild(tab);
        });
    }

    /**
     * Render statistics
     */
    renderStats(result) {
        const statsContainer = document.getElementById('comparison-stats');
        const stats = result.statistics;
        
        const changeRate = ((stats.added_lines + stats.removed_lines + stats.modified_lines) / stats.total_lines * 100).toFixed(1);
        
        const originalMemo = this.memos[0] || '';
        const comparedMemo = this.memos[result.comparison_index + 1] || '';
        
        // Memo information HTML
        const memoInfo = originalMemo || comparedMemo ? `
            <div class="memo-info">
                ${originalMemo ? `
                    <div class="memo-display">
                        <span class="memo-display-label">Baseline:</span>
                        <span class="memo-text">${this.escapeHtml(originalMemo)}</span>
                    </div>
                ` : ''}
                ${comparedMemo ? `
                    <div class="memo-display">
                        <span class="memo-display-label">Comparison:</span>
                        <span class="memo-text">${this.escapeHtml(comparedMemo)}</span>
                    </div>
                ` : ''}
            </div>
        ` : '';
        
        statsContainer.innerHTML = `
            ${memoInfo}
            <div class="stats-grid">
                <div class="stat-item">
                    <div class="stat-label">Total Lines</div>
                    <div class="stat-value">${stats.total_lines}</div>
                </div>
                <div class="stat-item stat-added">
                    <div class="stat-label">Added</div>
                    <div class="stat-value">+${stats.added_lines}</div>
                </div>
                <div class="stat-item stat-removed">
                    <div class="stat-label">Removed</div>
                    <div class="stat-value">-${stats.removed_lines}</div>
                </div>
                <div class="stat-item stat-modified">
                    <div class="stat-label">Modified</div>
                    <div class="stat-value">~${stats.modified_lines}</div>
                </div>
                <div class="stat-item">
                    <div class="stat-label">Unchanged</div>
                    <div class="stat-value">${stats.unchanged_lines}</div>
                </div>
                <div class="stat-item">
                    <div class="stat-label">Change Rate</div>
                    <div class="stat-value">${changeRate}%</div>
                </div>
            </div>
        `;
    }

    /**
     * Calculate statistics
     */
    calculateStats(differences) {
        const stats = {
            total_lines: 0,
            added_lines: 0,
            removed_lines: 0,
            modified_lines: 0,
            unchanged_lines: 0
        };
        
        differences.forEach(diff => {
            const diffType = diff.type || diff.diff_type;
            switch(diffType) {
                case 'added':
                    stats.added_lines++;
                    break;
                case 'removed':
                    stats.removed_lines++;
                    break;
                case 'modified':
                    stats.modified_lines++;
                    break;
                case 'unchanged':
                    stats.unchanged_lines++;
                    break;
            }
        });
        
        stats.total_lines = stats.added_lines + stats.removed_lines + 
                           stats.modified_lines + stats.unchanged_lines;
        
        return stats;
    }

    /**
     * Render current comparison result
     */
    renderCurrentComparison() {
        const currentResult = this.comparisonResults[this.currentTab];
        if (!currentResult) return;
        
        this.renderStats(currentResult);
        
        const contentContainer = document.getElementById('comparison-content');
        
        if (this.currentView === 'unified') {
            this.renderUnifiedView(currentResult, contentContainer);
        } else {
            this.renderSplitView(currentResult, contentContainer);
        }
    }

    /**
     * Render unified view
     */
    renderUnifiedView(result, container) {
        const filteredLines = this.getFilteredLinesWithCollapse(
            result.diff_lines || [], 
            this.currentTab
        );
        
        const html = filteredLines.map(item => {
            if (item.isCollapsed) {
                return this.renderCollapsedSection(item.sectionIndex, item.hiddenCount);
            }
            return this.renderDiffLine(item.line);
        }).join('');
        
        container.innerHTML = `
            <div class="diff-view unified-view">
                ${html}
            </div>
        `;
    }

    /**
     * Render split view (Git side-by-side style)
     */
    renderSplitView(result, container) {
        // Analyze diff_lines to create line pairs for split view
        const linePairs = this.createLinePairsFromDiff(result);
        
        // Apply filtering
        const filteredPairs = this.showUnchanged ? linePairs : 
            linePairs.filter(pair => pair.left.type !== 'unchanged' || pair.right.type !== 'unchanged');
        
        const html = `
            <div class="diff-view split-view">
                <div class="split-panel">
                    <div class="split-header">
                        <div class="header-content">
                            <div class="header-title">
                                <i class="fas fa-file-alt"></i>
                                Baseline Text
                            </div>
                            ${this.memos[0] ? `<div class="header-memo"><i class="fas fa-sticky-note"></i> ${this.escapeHtml(this.memos[0])}</div>` : ''}
                        </div>
                    </div>
                    <div class="diff-container">
                        ${this.renderSplitSide(filteredPairs.map(p => p.left))}
                    </div>
                </div>
                <div class="split-panel">
                    <div class="split-header">
                        <div class="header-content">
                            <div class="header-title">
                                <i class="fas fa-file-alt"></i>
                                Comparison Text #${result.comparison_index + 1}
                            </div>
                            ${this.memos[result.comparison_index + 1] ? `<div class="header-memo"><i class="fas fa-sticky-note"></i> ${this.escapeHtml(this.memos[result.comparison_index + 1])}</div>` : ''}
                        </div>
                    </div>
                    <div class="diff-container">
                        ${this.renderSplitSide(filteredPairs.map(p => p.right))}
                    </div>
                </div>
            </div>
        `;
        
        container.innerHTML = html;
    }

    /**
     * Create line pairs for split view from diff_lines
     */
    createLinePairsFromDiff(result) {
        const pairs = [];
        const diffLines = result.diff_lines || [];
        
        // Use diff_lines with original_content and compared_content
        if (diffLines.length > 0) {
            let leftLineNum = 1, rightLineNum = 1;
            
            for (const line of diffLines) {
                const lineType = line.diff_type || line.type;
                
                if (lineType === 'unchanged') {
                    pairs.push({
                        left: { 
                            type: 'unchanged', 
                            content: line.original_content || line.content, 
                            line_number: leftLineNum++ 
                        },
                        right: { 
                            type: 'unchanged', 
                            content: line.compared_content || line.content, 
                            line_number: rightLineNum++ 
                        }
                    });
                } else if (lineType === 'modified') {
                    // For modified lines, keep background color but add word-level markup
                    const leftContent = this.createWordDiffContent(line.original_content, line.content, 'removed');
                    const rightContent = this.createWordDiffContent(line.compared_content, line.content, 'added');
                    
                    pairs.push({
                        left: { 
                            type: 'removed',  // Keep removed type for background color
                            content: leftContent, 
                            line_number: leftLineNum++,
                            hasWordDiff: true  // Flag to indicate word-level diff markup
                        },
                        right: { 
                            type: 'added',  // Keep added type for background color
                            content: rightContent, 
                            line_number: rightLineNum++,
                            hasWordDiff: true  // Flag to indicate word-level diff markup
                        }
                    });
                } else if (lineType === 'added') {
                    pairs.push({
                        left: { type: 'empty', content: '', line_number: null },
                        right: { 
                            type: 'added', 
                            content: line.compared_content || line.content, 
                            line_number: rightLineNum++ 
                        }
                    });
                } else if (lineType === 'removed') {
                    pairs.push({
                        left: { 
                            type: 'removed', 
                            content: line.original_content || line.content, 
                            line_number: leftLineNum++ 
                        },
                        right: { type: 'empty', content: '', line_number: null }
                    });
                }
            }
        } else {
            // Fallback: use existing logic
            let leftLineNum = 1, rightLineNum = 1;
            
            for (const line of diffLines) {
                const lineType = line.type || line.diff_type;
                if (lineType === 'unchanged') {
                    pairs.push({
                        left: { ...line, type: lineType, line_number: leftLineNum++ },
                        right: { ...line, type: lineType, line_number: rightLineNum++ }
                    });
                } else if (lineType === 'added') {
                    pairs.push({
                        left: { type: 'empty', content: '', line_number: null },
                        right: { ...line, type: lineType, line_number: rightLineNum++ }
                    });
                } else if (lineType === 'removed') {
                    pairs.push({
                        left: { ...line, type: lineType, line_number: leftLineNum++ },
                        right: { type: 'empty', content: '', line_number: null }
                    });
                } else if (lineType === 'modified') {
                    // Process word-level differences if available
                    if (line.word_diff) {
                        pairs.push({
                            left: { type: 'removed', content: line.word_diff.original, line_number: leftLineNum++ },
                            right: { type: 'added', content: line.word_diff.changed, line_number: rightLineNum++ }
                        });
                    } else {
                        // For modified lines, separate original and changed content
                        const { original, changed } = this.extractModifiedContent(line.content);
                        pairs.push({
                            left: { type: 'removed', content: original, line_number: leftLineNum++ },
                            right: { type: 'added', content: changed, line_number: rightLineNum++ }
                        });
                    }
                }
            }
        }
        
        return pairs;
    }

    /**
     * Create word diff content for split view
     */
    createWordDiffContent(originalText, diffMarkup, side) {
        if (!diffMarkup || !diffMarkup.includes('[-') || !diffMarkup.includes('[+')) {
            return originalText;
        }
        
        // Parse the diff markup to extract changed words
        if (side === 'removed') {
            // For left side, show original text with removed words highlighted
            let result = diffMarkup;
            // Remove added parts
            result = result.replace(/\[\+[^\]]*\+\]/g, '');
            // Keep removed parts with markup
            return result;
        } else {
            // For right side, show new text with added words highlighted  
            let result = diffMarkup;
            // Remove removed parts
            result = result.replace(/\[-[^\]]*-\]/g, '');
            // Keep added parts with markup
            return result;
        }
    }

    /**
     * Extract original and changed content from modified lines
     */
    extractModifiedContent(content) {
        // Find and separate [- ... -][+ ... +] patterns
        const pattern = /\[-\s*(.*?)\s*-\]\[\+\s*(.*?)\s*\+\]/;
        const match = content.match(pattern);
        
        if (match) {
            return { original: match[1], changed: match[2] };
        }
        
        // Process removed parts
        let original = content.replace(/\[\+.*?\+\]/g, '').replace(/\[-\s*(.*?)\s*-\]/g, '$1');
        
        // Process added parts
        let changed = content.replace(/\[-.*?-\]/g, '').replace(/\[\+\s*(.*?)\s*\+\]/g, '$1');
        
        return { 
            original: original.trim() || content,
            changed: changed.trim() || content
        };
    }

    /**
     * Render one side of split view
     */
    renderSplitSide(lines) {
        return lines.map(line => {
            const lineNumDisplay = line.line_number !== null ? 
                `<span class="line-number">${line.line_number}</span>` : 
                '<span class="line-number empty"></span>';
            
            const className = `diff-line diff-${line.type}`;
            let content = '';
            
            if (line.type === 'empty') {
                content = '';
            } else if (line.hasWordDiff) {
                // Process word-level differences for lines with word diff markup
                content = this.processModifiedLineContent(line.content);
            } else {
                content = this.escapeHtml(line.content);
            }
            
            return `
                <div class="${className}">
                    ${lineNumDisplay}
                    <span class="line-content">${content}</span>
                </div>
            `;
        }).join('');
    }

    /**
     * Render diff line
     */
    renderDiffLine(line) {
        const prefixMap = {
            'added': '+',
            'removed': '-',
            'modified': '~',
            'unchanged': ' '
        };
        
        // Handle both 'type' and 'diff_type' for compatibility
        const lineType = line.type || line.diff_type;
        const prefix = prefixMap[lineType] || ' ';
        const content = this.processLineContent(line.content, lineType);
        
        return `
            <div class="diff-line diff-${lineType}">
                <span class="diff-prefix">${prefix}</span>
                <span class="line-content">${content}</span>
            </div>
        `;
    }

    /**
     * Process line content (word-level highlight)
     */
    processLineContent(content, type) {
        const escaped = this.escapeHtml(content || '');
        
        // Word-level difference highlight
        if (type === 'modified') {
            return escaped
                .replace(/\[-\s*(.*?)\s*-\]/g, '<span class="diff-removed-word">$1</span>')
                .replace(/\[\+\s*(.*?)\s*\+\]/g, '<span class="diff-added-word">$1</span>');
        }
        
        return escaped;
    }

    /**
     * Process modified line content for split view (with inline word highlighting)
     */
    processModifiedLineContent(content) {
        const escaped = this.escapeHtml(content || '');
        
        // Apply inline word-level highlighting
        return escaped
            .replace(/\[-\s*(.*?)\s*-\]/g, '<span class="inline-diff-removed">$1</span>')
            .replace(/\[\+\s*(.*?)\s*\+\]/g, '<span class="inline-diff-added">$1</span>');
    }

    /**
     * HTML escape
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Switch tab
     */
    switchTab(index) {
        this.currentTab = index;
        const tabs = document.querySelectorAll('.tab-button');
        tabs.forEach((tab, idx) => {
            tab.classList.toggle('active', idx === index);
        });
        this.renderCurrentComparison();
    }

    /**
     * Change view
     */
    changeView(view) {
        this.currentView = view;
        
        // Update button states
        document.querySelectorAll('[data-view]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.view === view);
        });
        
        this.renderCurrentComparison();
    }

    /**
     * Show/hide loading state
     */
    setLoading(isLoading) {
        const loadingEl = document.getElementById('loading');
        const compareBtn = document.getElementById('compare-btn');
        
        if (isLoading) {
            loadingEl.classList.remove('hidden');
            compareBtn.disabled = true;
            compareBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Comparing...';
        } else {
            loadingEl.classList.add('hidden');
            compareBtn.disabled = false;
            compareBtn.innerHTML = '<i class="fas fa-search"></i> Compare';
        }
    }

    /**
     * Show error message
     */
    showError(message) {
        const errorEl = document.getElementById('error-message');
        const errorText = errorEl.querySelector('.error-text');
        
        errorText.textContent = message;
        errorEl.classList.remove('hidden');
        
        // Scroll to error container
        errorEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        
        // Auto-hide after 5 seconds
        setTimeout(() => this.hideError(), 5000);
    }

    /**
     * Hide error message
     */
    hideError() {
        const errorEl = document.getElementById('error-message');
        errorEl.classList.add('hidden');
    }

    /**
     * Handle keyboard shortcuts
     */
    handleKeyboardShortcuts(e) {
        // Ctrl/Cmd + Enter: Execute comparison
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            this.compareTexts();
        }
        
        // Ctrl/Cmd + N: Add new text
        if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
            e.preventDefault();
            this.addTextInput();
        }
        
        // Escape: Close modal
        if (e.key === 'Escape') {
            this.closeModal();
        }
    }

    /**
     * Show modal
     */
    showModal() {
        const modal = document.getElementById('help-modal');
        modal.classList.remove('hidden');
    }

    /**
     * Close modal
     */
    closeModal() {
        const modal = document.getElementById('help-modal');
        modal.classList.add('hidden');
    }

    /**
     * Create filtered line list with collapsed sections (GitHub style)
     */
    getFilteredLinesWithCollapse(diffLines, tabIndex) {
        const result = [];
        const tabKey = `tab-${tabIndex}`;
        
        // Map collapsed sections to line indices
        const collapsedSections = this.findCollapsibleSections(diffLines);
        
        for (let i = 0; i < diffLines.length; i++) {
            const sectionIndex = collapsedSections.findIndex(s => s.start === i);
            const isCollapsed = this.collapsedState[tabKey]?.[sectionIndex] !== false; // Default: collapsed
            
            // Filter unchanged lines (when showUnchanged is false)
            const lineType = diffLines[i].type || diffLines[i].diff_type;
            if (!this.showUnchanged && lineType === 'unchanged') {
                continue;
            }
            
            // Check if this is the start of a collapsed section
            if (sectionIndex !== -1 && isCollapsed) {
                const section = collapsedSections[sectionIndex];
                
                // Add collapsed section header
                result.push({
                    isCollapsed: true,
                    sectionIndex: sectionIndex,
                    hiddenCount: section.end - section.start + 1
                });
                
                // Skip lines in collapsed section and move to end point
                i = section.end;
                continue;
            }
            
            // Add regular line
            result.push({ line: diffLines[i] });
        }
        
        return result;
    }

    /**
     * Find sections that can be collapsed (consecutive unchanged lines)
     */
    findCollapsibleSections(diffLines) {
        const sections = [];
        const minCollapsibleLines = 5; // Minimum lines to create a collapsible section
        
        let start = -1;
        let count = 0;
        
        for (let i = 0; i < diffLines.length; i++) {
            const lineType = diffLines[i].type || diffLines[i].diff_type;
            if (lineType === 'unchanged') {
                if (start === -1) {
                    start = i;
                }
                count++;
            } else {
                if (count >= minCollapsibleLines) {
                    sections.push({ start, end: i - 1 });
                }
                start = -1;
                count = 0;
            }
        }
        
        // Check for trailing section
        if (count >= minCollapsibleLines) {
            sections.push({ start, end: diffLines.length - 1 });
        }
        
        return sections;
    }

    /**
     * Render collapsed section (improved clean UI)
     */
    renderCollapsedSection(sectionIndex, hiddenLines) {
        return `
            <div class="diff-line clean-collapsed-section" onclick="textDiffFinderApp.toggleCollapsedSection(${sectionIndex})" title="Click to expand ${hiddenLines} lines">
                <div class="collapsed-content">
                    <div class="collapsed-icon">
                        <svg width="16" height="16" viewBox="0 0 16 16">
                            <path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0zM5 7.5a.5.5 0 0 0 0 1h6a.5.5 0 0 0 0-1H5z" fill="currentColor"/>
                        </svg>
                    </div>
                    <div class="collapsed-info">
                        <div class="dotted-line"></div>
                        <div class="collapsed-text">
                            <svg class="expand-icon" width="12" height="12" viewBox="0 0 16 16">
                                <path d="M3.5 5.5L8 10l4.5-4.5L11 4 8 7 5 4 3.5 5.5z" fill="currentColor"/>
                            </svg>
                    <span class="hidden-lines-text">${hiddenLines} lines hidden</span>
                    <span class="expand-hint">Click to expand</span>
                        </div>
                        <div class="dotted-line"></div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Toggle collapsed section expand/collapse
     */
    toggleCollapsedSection(sectionIndex) {
        const tabKey = `tab-${this.currentTab}`;
        
        if (!this.collapsedState[tabKey]) {
            this.collapsedState[tabKey] = {};
        }
        
        // Toggle current state (undefined or true is collapsed, false is expanded)
        const currentState = this.collapsedState[tabKey][sectionIndex] !== false;
        this.collapsedState[tabKey][sectionIndex] = !currentState;
        
        // Re-render
        this.renderCurrentComparison();
    }
}

// Global functions
function removeTextInput(index) {
    textDiffFinderApp.removeTextInput(index);
}

function showModal() {
    textDiffFinderApp.showModal();
}

function closeModal() {
    textDiffFinderApp.closeModal();
}

// Initialize Text Diff Finder app
let textDiffFinderApp;

document.addEventListener('DOMContentLoaded', () => {
    textDiffFinderApp = new TextDiffFinderApp();
    console.log('Text Diff Finder initialized');
    console.info('Text Diff Finder ready to use');
});