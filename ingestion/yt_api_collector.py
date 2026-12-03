"""
Legal YouTube Data API v3 comment/reply collector with strict Privacy-by-Design.

All raw author identifiers (authorChannelId / handle) are hashed immediately in memory
using Salted SHA-256 into opaque ``ACC_<12-hex>`` pseudonyms. Zero raw usernames,
handles, channel URLs, or profile image URLs are ever written to disk.
"""

from __future__ import annotations

import hashlib
import os
from dataclasses import dataclass
from typing import Any


def anonymize_channel_id(raw_channel_id: str, salt: str | None = None) -> str:
    """Hash a raw channel ID in memory to an irreversible ACC_<12-hex> token."""
    effective_salt = salt if salt is not None else os.environ.get("ASTROTURF_HASH_SALT", "astroturfgraph-v1-salt")
    payload = f"{effective_salt}::{raw_channel_id}".encode("utf-8")
    digest = hashlib.sha256(payload).hexdigest()[:12]
    return f"ACC_{digest}"


@dataclass(frozen=True)
class AnonymizedCommentRow:
    video_id: str
    channel_name: str
    category: str
    comment_id: str
    account_hash: str
    parent_hash: str | None
    published_at: str
    like_count: int
    comment_text: str


def fetch_video_comments_anonymized(
    video_id: str,
    channel_name: str,
    category: str,
    api_key: str | None = None,
    max_pages: int = 5,
    salt: str | None = None,
) -> list[AnonymizedCommentRow]:
    """
    Collect top-level comments and nested replies via YouTube Data API v3.

    Requires ``YOUTUBE_API_KEY`` in environment or ``api_key`` argument.
    Performs immediate in-memory SHA-256 anonymization before returning rows.
    """
    key = api_key or os.environ.get("YOUTUBE_API_KEY")
    if not key:
        raise RuntimeError(
            "YOUTUBE_API_KEY is not configured. Supply a valid YouTube Data API v3 key "
            "or run pipelines/build_astroturf_store.py for controlled corpus verification."
        )

    from googleapiclient.discovery import build

    youtube = build("youtube", "v3", developerKey=key, cache_discovery=False)
    rows: list[AnonymizedCommentRow] = []
    page_token: str | None = None

    for _ in range(max_pages):
        response: dict[str, Any] = (
            youtube.commentThreads()
            .list(
                part="snippet,replies",
                videoId=video_id,
                maxResults=100,
                textFormat="plainText",
                pageToken=page_token,
            )
            .execute()
        )
        for item in response.get("items", []):
            top = item["snippet"]["topLevelComment"]
            top_snip = top["snippet"]
            raw_top_author = top_snip.get("authorChannelId", {}).get("value") or top["id"]
            top_hash = anonymize_channel_id(raw_top_author, salt=salt)
            rows.append(
                AnonymizedCommentRow(
                    video_id=video_id,
                    channel_name=channel_name,
                    category=category,
                    comment_id=top["id"],
                    account_hash=top_hash,
                    parent_hash=None,
                    published_at=top_snip["publishedAt"],
                    like_count=int(top_snip.get("likeCount", 0)),
                    comment_text=top_snip.get("textDisplay", ""),
                )
            )
            for rep in item.get("replies", {}).get("comments", []):
                rep_snip = rep["snippet"]
                raw_rep_author = rep_snip.get("authorChannelId", {}).get("value") or rep["id"]
                rows.append(
                    AnonymizedCommentRow(
                        video_id=video_id,
                        channel_name=channel_name,
                        category=category,
                        comment_id=rep["id"],
                        account_hash=anonymize_channel_id(raw_rep_author, salt=salt),
                        parent_hash=top_hash,
                        published_at=rep_snip["publishedAt"],
                        like_count=int(rep_snip.get("likeCount", 0)),
                        comment_text=rep_snip.get("textDisplay", ""),
                    )
                )
        page_token = response.get("nextPageToken")
        if not page_token:
            break

    return rows
