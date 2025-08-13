# Text Diff Finder 🔍

**Web-based text comparison tool with Git-style diff visualization**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Python 3.10+](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/downloads/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-green.svg)](https://fastapi.tiangolo.com/)

Text Diff Finder is a modern web application for comparing multiple texts simultaneously. It provides Git-style diff visualization with an intuitive interface for analyzing text differences.

## ✨ Key Features

- **Multiple Text Comparison** - Compare up to 10 texts simultaneously against a baseline
- **Git-style Diff Visualization** - Familiar diff format with color-coded changes
- **Dual View Modes** - Unified (Git-style) and Split (side-by-side) views
- **Real-time Analysis** - Instant difference detection with detailed statistics
- **Line-by-line Tracking** - Precise tracking of additions, deletions, and modifications
- **Context Folding** - Collapsible unchanged sections for better focus
- **Memo Support** - Add notes to each text for better organization
- **Responsive Design** - Works seamlessly on desktop and mobile devices

## 🚀 Quick Start

### Prerequisites

- Python 3.10 or higher
- uv package manager (recommended) or pip

### Installation

```bash
# Clone repository
git clone https://github.com/larrabee-kor/text-diff-finder.git
cd text-diff-finder

# Install Python dependencies using uv
uv sync

# Or using pip
pip install -r requirements.txt
```

### Running the Application

```bash
# Start the server using uv
uv run uvicorn server.main:app --reload --host 0.0.0.0 --port 8000

# Or using Python directly
python -m uvicorn server.main:app --reload --host 0.0.0.0 --port 8000

# The application will be available at:
# - Web Interface: http://localhost:8000/static/index.html
# - API Documentation: http://localhost:8000/docs
# - ReDoc: http://localhost:8000/redoc
```

## 🏗️ Project Structure

```
text-diff-finder/
├── server/                    # Python FastAPI Backend
│   ├── __init__.py           # Package initialization
│   ├── main.py               # API endpoints and app configuration
│   ├── models.py             # Pydantic models for data validation
│   └── diff_engine.py        # Core diff algorithm implementation
│
├── frontend/                  # Web Frontend
│   ├── index.html            # Main HTML interface
│   ├── script.js             # JavaScript application logic
│   └── style.css             # CSS styles
│
├── pyproject.toml            # Python project configuration
├── uv.lock                   # Dependency lock file
├── LICENSE                   # MIT License
└── README.md                 # This file
```

## 💻 API Endpoints

### Core Endpoints

- `GET /` - API information and status
- `POST /api/compare` - Compare multiple texts
- `POST /api/compare/stats` - Compare texts with detailed statistics
- `GET /api/health` - Health check endpoint

### Static Files

- `GET /static/index.html` - Main web interface
- `GET /docs` - Interactive API documentation (Swagger UI)
- `GET /redoc` - Alternative API documentation (ReDoc)

## 🔧 API Usage Example

### Compare Texts

```bash
curl -X POST "http://localhost:8000/api/compare" \
  -H "Content-Type: application/json" \
  -d '{
    "texts": [
      "This is the original text.",
      "This is the modified text.",
      "This is another version."
    ]
  }'
```

### Response Format

```json
{
  "comparisons": [
    {
      "comparison_index": 1,
      "differences": [
        {
          "type": "modified",
          "base_line": 1,
          "base_text": "This is the original text.",
          "compare_line": 1,
          "compare_text": "This is the modified text."
        }
      ],
      "statistics": {
        "total_lines": 1,
        "added_lines": 0,
        "removed_lines": 0,
        "modified_lines": 1,
        "unchanged_lines": 0
      }
    }
  ],
  "total_comparisons": 2
}
```

## 🎨 User Interface

### Main Features

1. **Text Input Area**
   - Baseline text (first input) - the reference for all comparisons
   - Comparison texts - texts to compare against the baseline
   - Memo field for each text to add descriptions

2. **Comparison Controls**
   - Add Text button - add more texts to compare (up to 10)
   - Compare button - run the comparison analysis
   - Keyboard shortcuts: Ctrl+Enter to compare

3. **Results Display**
   - Tab navigation for multiple comparisons
   - Statistics panel showing changes summary
   - Diff view with color-coded changes:
     - 🟢 Green (+) - Added lines
     - 🔴 Red (-) - Removed lines
     - 🟡 Yellow (~) - Modified lines
     - ⚪ Gray - Unchanged lines

4. **View Options**
   - Unified view - Git-style inline diff
   - Split view - Side-by-side comparison
   - Toggle unchanged lines visibility

## 🛠️ Development

### Backend Development

The backend uses FastAPI with the following key components:

- **diff_engine.py** - Core diff algorithm using difflib
- **models.py** - Pydantic models for request/response validation
- **main.py** - FastAPI application and routing

### Frontend Development

The frontend is built with vanilla JavaScript for maximum performance:

- **TextDiffFinderApp** - Main application class
- **Event-driven architecture** - Responsive user interactions
- **Dynamic DOM manipulation** - Efficient rendering
- **Responsive design** - Mobile-friendly interface

## 📝 Configuration

### Server Configuration

Modify server startup parameters:

```python
# In server/main.py or via command line
host="0.0.0.0"  # Bind address
port=8000       # Port number
reload=True     # Auto-reload on changes
```

### CORS Settings

Configure allowed origins in `server/main.py`:

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Specify allowed origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- FastAPI for the excellent web framework
- Python difflib for the diff algorithm
- Font Awesome for the icons
- The open-source community for inspiration

## 📧 Contact

For questions or support, please open an issue on GitHub.

---

**Made with ❤️ by the Text Diff Finder Team**