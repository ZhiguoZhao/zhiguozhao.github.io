"""Refresh public aggregate counts. Only read Abacus, never count the job as a visit."""

import json
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import urlopen


def read_count(site, day):
    url = f"https://abacus.jasoncameron.dev/get/zhiguozhao.github.io/{site}-{day}"
    try:
        with urlopen(url, timeout=10) as response:
            value = json.load(response)["value"]
    except HTTPError as error:
        if error.code != 404 or json.load(error).get("error") != "Key not found":
            raise
        value = 0
    if type(value) is not int or value < 0:
        raise ValueError("Invalid visitor count")
    return {"value": value, "time": int(time.time() * 1000)}


path = Path("daily.json")
previous = json.loads(path.read_text()) if path.exists() else {}
today = datetime.now(timezone(timedelta(hours=8))).date()
data = {}
updated = 0
for site in ("homepage", "aplaw-v2x", "trace-vla"):
    data[site] = {}
    for offset in range(7):
        day = (today - timedelta(days=offset)).isoformat()
        if day < "2026-12-17":
            break
        entry = previous.get(site, {}).get(day)
        # Recheck yesterday to capture any visits after the last run of that day.
        if offset < 2 or entry is None:
            try:
                entry = read_count(site, day)
                updated += 1
            except (OSError, ValueError, KeyError, TypeError) as error:
                print(f"::warning::Cannot update {site} for {day}: {error}")
        if entry is not None:
            data[site][day] = entry

if not updated:
    raise RuntimeError("No counters could be read. Keeping the previous snapshot.")
path.write_text(json.dumps(data, indent=2, sort_keys=True) + "\n")
