"""
FastAPI Main Application
Text comparison web service with Git-style diff visualization
"""
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
import logging
from typing import Dict, Any

from .models import TextInput, ComparisonResponse, ErrorResponse
from .diff_engine import TextDiffEngine

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create FastAPI application
app = FastAPI(
    title="Text Diff Finder API",
    description="Web application for text comparison with Git-style diff visualization",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configure CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For development, restrict to specific domains in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize text comparison engine
diff_engine = TextDiffEngine()

# Serve static files (frontend)
app.mount("/static", StaticFiles(directory="frontend"), name="static")


@app.get("/")
async def root():
    """Root endpoint - API information"""
    return {
        "message": "Text Diff API", 
        "version": "1.0.0",
        "docs": "/docs",
        "frontend": "/static/index.html"
    }


@app.post("/api/compare", response_model=ComparisonResponse)
async def compare_texts(text_input: TextInput):
    """
    Text comparison API endpoint
    
    Compares the first text against all other texts and returns
    Git diff style differences.
    
    Args:
        text_input: Texts to compare
        
    Returns:
        ComparisonResponse: Comparison results with diff information
        
    Raises:
        HTTPException: If input validation fails
    """
    try:
        # Input validation
        if len(text_input.texts) < 2:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="At least 2 texts are required for comparison"
            )
        
        if len(text_input.texts) > 10:  # Limit to maximum 10 texts
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Maximum 10 texts allowed for comparison"
            )
        
        # Validate non-empty texts
        for i, text in enumerate(text_input.texts):
            if not text.strip():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Text at index {i} is empty"
                )
        
        logger.info(f"Comparing {len(text_input.texts)} texts")
        
        # Perform text comparison
        comparisons = diff_engine.compare_multiple_texts(text_input.texts)
        
        return ComparisonResponse(
            comparisons=comparisons,
            total_comparisons=len(comparisons)
        )
        
    except ValueError as e:
        logger.error(f"Value error during comparison: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"Unexpected error during comparison: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error during text comparison"
        )


@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "service": "text-diff-api"}


@app.post("/api/compare/stats")
async def compare_texts_with_stats(text_input: TextInput):
    """
    Text comparison API with detailed statistics
    
    Args:
        text_input: Texts to compare
        
    Returns:
        dict: Comparison results with statistical analysis
    """
    try:
        if len(text_input.texts) < 2:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="At least 2 texts are required for comparison"
            )
        
        # Perform text comparison
        comparisons = diff_engine.compare_multiple_texts(text_input.texts)
        
        # Generate statistics for each comparison
        comparison_stats = []
        for comparison in comparisons:
            stats = diff_engine.get_statistics(comparison)
            comparison_stats.append({
                "comparison_index": comparison.comparison_index,
                "statistics": stats
            })
        
        return {
            "comparisons": [comp.dict() for comp in comparisons],
            "total_comparisons": len(comparisons),
            "statistics": comparison_stats
        }
        
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"Error in stats comparison: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Internal server error"
        )


# Exception handlers
@app.exception_handler(404)
async def not_found_handler(request, exc):
    return JSONResponse(
        status_code=404,
        content={"error": "Not found", "detail": "The requested resource was not found"}
    )


@app.exception_handler(500)
async def internal_error_handler(request, exc):
    logger.error(f"Internal server error: {str(exc)}")
    return JSONResponse(
        status_code=500,
        content={"error": "Internal server error", "detail": "An unexpected error occurred"}
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "backend.main:app", 
        host="0.0.0.0", 
        port=8000, 
        reload=True,
        log_level="info"
    )