from collections import defaultdict, deque
from threading import Lock
import time
from typing import Deque, Dict, Optional

from fastapi import HTTPException, Request, status

from app.core.config import settings

try:
    import redis  # type: ignore
except ImportError:  # pragma: no cover
    redis = None


class RateLimiter:
    """
    Sliding-window rate limiter using Redis when reachable, with thread-safe
    in-memory fallback for single-instance or local development environments.
    """

    def __init__(self) -> None:
        self._lock = Lock()
        self._memory_buckets: Dict[str, Deque[float]] = defaultdict(deque)
        self._redis_client: Optional[object] = None
        self._redis_checked = False

    def _get_redis(self):
        if self._redis_checked:
            return self._redis_client
        self._redis_checked = True
        if redis is None or not settings.REDIS_URL:
            return None
        try:
            client = redis.Redis.from_url(settings.REDIS_URL, socket_connect_timeout=0.5, socket_timeout=0.5)
            client.ping()
            self._redis_client = client
        except Exception:
            self._redis_client = None
        return self._redis_client

    def check(self, key: str, limit: int, window_seconds: int) -> None:
        now = time.time()
        client = self._get_redis()
        if client is not None:
            try:
                pipe = client.pipeline()
                redis_key = f"devflow:rl:{key}"
                pipe.zremrangebyscore(redis_key, 0, now - window_seconds)
                pipe.zadd(redis_key, {f"{now}": now})
                pipe.zcard(redis_key)
                pipe.expire(redis_key, window_seconds)
                _, _, count, _ = pipe.execute()
                if count > limit:
                    raise HTTPException(
                        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                        detail="Too many requests. Please wait a moment and try again.",
                        headers={"Retry-After": str(window_seconds)},
                    )
                return
            except HTTPException:
                raise
            except Exception:
                pass

        with self._lock:
            bucket = self._memory_buckets[key]
            cutoff = now - window_seconds
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= limit:
                retry_after = max(1, int(window_seconds - (now - bucket[0])))
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many requests. Please wait a moment and try again.",
                    headers={"Retry-After": str(retry_after)},
                )
            bucket.append(now)

    def reset(self) -> None:
        with self._lock:
            self._memory_buckets.clear()


rate_limiter = RateLimiter()


def rate_limit_dependency(scope: str, limit: int, window_seconds: int):
    def _dependency(request: Request) -> None:
        if settings.APP_ENV == "test":
            return
        client_ip = request.client.host if request.client else "unknown"
        rate_limiter.check(f"{scope}:{client_ip}", limit=limit, window_seconds=window_seconds)

    return _dependency
