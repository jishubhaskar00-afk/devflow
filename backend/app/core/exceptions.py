from typing import Any, Dict, List

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(HTTPException)
    async def http_exception_handler(_: Request, exc: HTTPException) -> JSONResponse:
        detail = exc.detail if isinstance(exc.detail, str) else "Request failed"
        payload: Dict[str, Any] = {
            "detail": detail,
            "code": f"http_{exc.status_code}",
        }
        if not isinstance(exc.detail, str):
            payload["meta"] = exc.detail
        return JSONResponse(
            status_code=exc.status_code,
            content=payload,
            headers=exc.headers,
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
        formatted_errors: List[Dict[str, str]] = []
        for err in exc.errors():
            loc = ".".join(str(part) for part in err.get("loc", []) if part != "body")
            formatted_errors.append(
                {
                    "field": loc or "request",
                    "message": str(err.get("msg", "Invalid value")),
                }
            )
        summary = formatted_errors[0]["message"] if formatted_errors else "Validation failed"
        return JSONResponse(
            status_code=422,
            content={
                "detail": summary,
                "code": "validation_error",
                "errors": formatted_errors,
            },
        )
