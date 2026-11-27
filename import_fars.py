"""Build public county extracts from the official 2023 and 2024 FARS National CSV ZIPs."""
import csv
import io
import sys
import zipfile
from pathlib import Path

counties = {"13": "Maricopa", "19": "Pima"}
rows = {county: [] for county in counties.values()}
seen = set()
for path in sys.argv[1:]:
    with zipfile.ZipFile(path) as archive:
        source = next(n for n in archive.namelist() if Path(n).name.lower() == "accident.csv")
        with archive.open(source) as raw:
            for record in csv.DictReader(io.TextIOWrapper(raw, encoding="latin1")):
                if record["STATE"] != "4" or record["COUNTY"] not in counties:
                    continue
                county = counties[record["COUNTY"]]
                year = int(record["YEAR"])
                case = int(record["ST_CASE"])
                if year not in (2023, 2024) or (year, case) in seen:
                    raise ValueError("Unexpected year or duplicate FARS crash")
                seen.add((year, case))
                rows[county].append((year, county, int(record["MONTH"]), case,
                                     int(record["VE_TOTAL"]), int(record["FATALS"])))
for county, records in rows.items():
    if {r[0] for r in records} != {2023, 2024}:
        raise ValueError("Both years are required")
for county, records in rows.items():
    with (Path(__file__).parent / "public" / (county.lower() + "-fars.csv")).open("w", newline="") as out:
        writer = csv.writer(out, lineterminator="\n")
        writer.writerow(("year", "county", "month", "fars_case", "vehicles", "fatalities"))
        writer.writerows(sorted(records))
    print(county, len(records))

