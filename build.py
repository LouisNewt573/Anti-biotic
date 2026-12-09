#!/usr/bin/env python3
"""
Build script to bundle data/*.json + docs/*.md + app/* into a single offline-ready index.html.
Usage: python3 build.py
"""
import json
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data"
DOCS_DIR = ROOT / "docs"
APP_DIR = ROOT / "app"
OUT_HTML = ROOT / "index.html"

DOC_META = {
    "IDSA_2026_AMR_Guidance": {
        "title": "IDSA 2026 Guidance: Treatment of AMR Gram-Negative Infections",
        "category": "Quốc tế · IDSA",
        "year": 2026,
        "priority": 1,
        "description": "Hướng dẫn toàn văn mới nhất (2026) của Hiệp hội Bệnh truyền nhiễm Hoa Kỳ về ESBL-E, AmpC-E, CRE, DTR P. aeruginosa, CRAB và S. maltophilia.",
    },
    "IDSA_2026_AMR_Table1_Dosing": {
        "title": "IDSA 2026 – Table 1: Adult Antibiotic Dosing",
        "category": "Quốc tế · IDSA",
        "year": 2026,
        "priority": 2,
        "description": "Bảng liều khuyến cáo ở người lớn (chức năng gan/thận bình thường) và hướng dẫn truyền kéo dài.",
    },
    "IDSA_2026_AMR_Table2_Breakpoints": {
        "title": "IDSA 2026 – Table 2: CLSI 2026 Susceptible Breakpoints",
        "category": "Quốc tế · IDSA",
        "year": 2026,
        "priority": 3,
        "description": "Điểm gãy nhạy cảm CLSI M100 ấn bản 36 (2026) và điểm gãy FDA cho các kháng sinh Gram âm.",
    },
    "IDSA_2026_AMR_Supplemental": {
        "title": "IDSA 2026 – Supplemental Material (TDM & PK/PD Notes)",
        "category": "Quốc tế · IDSA",
        "year": 2026,
        "priority": 4,
        "description": "Ghi chú chi tiết về TDM aminoglycoside, pha truyền Y-site ceftazidime-avibactam + aztreonam, meropenem, TMP-SMX.",
    },
    "WHO_AWaRe_Update_Meningitis_2025": {
        "title": "WHO Guidelines Update (04/2025): Meningitis",
        "category": "Quốc tế · WHO",
        "year": 2025,
        "priority": 5,
        "description": "Cập nhật phác đồ chẩn đoán và điều trị viêm màng não cấp tính (ngưỡng Listeria >60 tuổi, thời gian 7 ngày, corticosteroid).",
    },
    "WHO_AWaRe_Update_Children_2024": {
        "title": "WHO Guidelines Update (12/2024): Infants 0–59 days & Children",
        "category": "Quốc tế · WHO",
        "year": 2024,
        "priority": 6,
        "description": "Nhiễm khuẩn nặng ở trẻ nhũ nhi 0–59 ngày, viêm phổi và tiêu chảy ở trẻ đến 10 tuổi.",
    },
    "WHO_AWaRe_Update_STI_2024": {
        "title": "WHO Guidelines Update (07/2024): STIs",
        "category": "Quốc tế · WHO",
        "year": 2024,
        "priority": 7,
        "description": "Cập nhật điều trị lậu (Ceftriaxone 1 g IM), Chlamydia (Doxycycline 7 ngày), Giang mai, Trichomonas.",
    },
    "VN_BV_Benh_Nhiet_Doi_So_tay_Khang_sinh": {
        "title": "BV Bệnh Nhiệt đới TP.HCM: Sổ tay Hướng dẫn Sử dụng Kháng sinh",
        "category": "Việt Nam · Bệnh viện",
        "year": 2026,
        "priority": 8,
        "description": "Lưu đồ phân tầng nguy cơ đa kháng, TDM Vancomycin/Aminoglycoside, xử trí CRE/DTR-PA/CRAB/S. maltophilia.",
    },
    "VN_BYT_QD2115_2023_So_tay_QLSD_khang_sinh": {
        "title": "Bộ Y tế – QĐ 2115/QĐ-BYT (2023): Sổ tay Quản lý sử dụng kháng sinh",
        "category": "Việt Nam · Bộ Y tế",
        "year": 2023,
        "priority": 9,
        "description": "Hướng dẫn chương trình quản lý sử dụng kháng sinh (AMS) và Phụ lục 8 danh mục kháng sinh Nhóm 1 – Nhóm 2 (QĐ 5631).",
    },
    "VN_VNACCM_2020_Huong_dan_chung_su_dung_khang_sinh": {
        "title": "Hội Hồi sức Cấp cứu & Chống độc VN (2020): Hướng dẫn chung sử dụng KS",
        "category": "Việt Nam · Hội chuyên khoa",
        "year": 2020,
        "priority": 10,
        "description": "Phân tầng 3 nhóm nguy cơ đa kháng theo cơ quan (BSI, L-RTI, IAI, UTI, SSTI), bảng liều người lớn/trẻ em và bảng chỉnh liều suy thận.",
    },
    "VN_BYT_QD708_2015_Huong_dan_su_dung_khang_sinh": {
        "title": "Bộ Y tế – QĐ 708/QĐ-BYT (2015): Hướng dẫn sử dụng kháng sinh",
        "category": "Việt Nam · Bộ Y tế",
        "year": 2015,
        "priority": 11,
        "description": "Tài liệu chuyên môn khung toàn quốc (333 trang). Lưu ý niên đại 2015 khi áp dụng cho các tác nhân đa kháng.",
    },
    "VN_BV_Nhi_Trung_Uong_Nhiem_Khuan_Nhi_Khoa": {
        "title": "BV Nhi Trung ương (2018): Hướng dẫn Chẩn đoán & Điều trị Nhiễm khuẩn Trẻ em",
        "category": "Việt Nam · Nhi khoa",
        "year": 2018,
        "priority": 12,
        "description": "Trích xuất đầy đủ các chương nhiễm khuẩn trọng tâm (Sơ sinh, Viêm phổi, VMN, NKH, Ho gà, Tiêu chảy, NKTN, Tai Mũi Họng, Viêm xương, Da liễu) và nguyên tắc tính liều Nhi khoa.",
    },
    "Pediatric_Injectable_Antibiotics_Teddy_Bear_10th": {
        "title": "ASHP Teddy Bear Book (10th Ed.): Pediatric Injectable Antibiotics",
        "category": "Quốc tế · Nhi khoa (ASHP Teddy Bear)",
        "year": 2014,
        "priority": 13,
        "description": "39 chuyên luận kháng sinh tiêm truyền nhi khoa & sơ sinh (liều theo tuổi/cân nặng, nồng độ pha tối đa, tốc độ truyền, dung môi tương thích, lưu ý tá dược benzyl alcohol/propylene glycol).",
    },
    "IDSA_PIDS_2023_Pediatric_Bacterial_Arthritis": {
        "title": "PIDS / IDSA 2023 Guideline: Acute Bacterial Arthritis in Pediatrics",
        "category": "Quốc tế · Nhi khoa (IDSA/PIDS)",
        "year": 2023,
        "priority": 13,
        "description": "Hướng dẫn chẩn đoán, dẫn lưu dịch khớp, lựa chọn kháng sinh (S. aureus, Kingella) và rút ngắn thời gian điều trị 10–14 ngày viêm khớp nhiễm khuẩn trẻ em.",
    },
    "IDSA_PIDS_2021_Pediatric_Osteomyelitis": {
        "title": "PIDS / IDSA 2021 Guideline: Acute Hematogenous Osteomyelitis in Pediatrics",
        "category": "Quốc tế · Nhi khoa (IDSA/PIDS)",
        "year": 2021,
        "priority": 14,
        "description": "Hướng dẫn điều trị viêm xương tủy cấp đường máu ở trẻ em, chuyển đổi kháng sinh uống sớm và thời gian 3–4 tuần.",
    },
    "Pediatric_Pertussis_Consensus_2024": {
        "title": "Expert Consensus for Pertussis in Children (2024) & Antimicrobial Care",
        "category": "Quốc tế · Nhi khoa",
        "year": 2024,
        "priority": 15,
        "description": "Đồng thuận 2024 về xử trí Ho gà trẻ em (Azithromycin ở trẻ <1 tháng, TMP-SMX/Beta-lactam khi kháng macrolide).",
    },
    "AAP_IDSA_Pediatric_Sinusitis": {
        "title": "AAP & IDSA Review: Acute Bacterial Rhinosinusitis (ABRS) in Children",
        "category": "Quốc tế · Nhi khoa (AAP/IDSA)",
        "year": 2020,
        "priority": 16,
        "description": "Tiêu chuẩn chẩn đoán viêm mũi xoang vi khuẩn trẻ em và phác đồ Amoxicillin-clavulanate / Amoxicillin.",
    },
    "AAP_Pediatric_UTI_Review": {
        "title": "AAP Pediatric UTI Management Review (2–24 Months & Older Children)",
        "category": "Quốc tế · Nhi khoa (AAP)",
        "year": 2020,
        "priority": 17,
        "description": "Tổng quan thực hành chuẩn AAP trong chẩn đoán, cấy nước tiểu và kháng sinh điều trị NKTN trẻ em.",
    },
    "AAP_Acute_Otitis_Media_Children": {
        "title": "AAP / AAFP Clinical Practice Guideline: Acute Otitis Media in Children",
        "category": "Quốc tế · Nhi khoa (AAP)",
        "year": 2013,
        "priority": 18,
        "description": "Tiêu chuẩn theo dõi 48–72h vs kháng sinh ngay, Amoxicillin liều cao 80–90 mg/kg/ngày và phác đồ thất bại điều trị AOM.",
    },
    "IDSA_GAS_Pharyngitis": {
        "title": "IDSA Guideline: Group A Streptococcal (GAS) Pharyngitis",
        "category": "Quốc tế · Nhi khoa (IDSA)",
        "year": 2012,
        "priority": 19,
        "description": "Hướng dẫn chẩn đoán viêm họng Liên cầu nhóm A và phác đồ Penicillin/Amoxicillin 10 ngày phòng thấp tim.",
    },
}


def load_json(name: str):
    path = DATA_DIR / name
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def preprocess_markdown(doc_id: str, text: str) -> str:
    # Rewrite BVBND relative image URLs to full source URLs so offline view shows clean external link cards
    if "Benh_Nhiet_Doi" in doc_id or "/media/wiki/images/" in text:
        text = text.replace("(/media/wiki/images/", "(http://emed.bvbnd.vn/media/wiki/images/")
        text = text.replace("](/media/wiki/images/", "](http://emed.bvbnd.vn/media/wiki/images/")
    return text


def chunk_markdown(doc_id: str, text: str, max_chars: int = 3200):
    lines = text.splitlines()
    chunks = []
    cur_lines = []
    cur_heading = "Mở đầu"
    cur_level = 1
    cur_page = None
    seq = 0

    def flush():
        nonlocal seq, cur_lines
        body = "\n".join(cur_lines).strip()
        if not body:
            cur_lines = []
            return
        # Split oversized chunks cleanly on paragraph boundaries
        if len(body) <= max_chars:
            seq += 1
            chunks.append(
                {
                    "id": f"{doc_id}_{seq}",
                    "docId": doc_id,
                    "heading": cur_heading,
                    "level": cur_level,
                    "page": cur_page,
                    "text": body,
                }
            )
        else:
            paras = re.split(r"\n{2,}", body)
            buf = []
            buf_len = 0
            part_no = 1
            for p in paras:
                if buf and buf_len + len(p) + 2 > max_chars:
                    seq += 1
                    suffix = f" (tiếp {part_no})" if part_no > 1 else ""
                    chunks.append(
                        {
                            "id": f"{doc_id}_{seq}",
                            "docId": doc_id,
                            "heading": f"{cur_heading}{suffix}",
                            "level": cur_level,
                            "page": cur_page,
                            "text": "\n\n".join(buf),
                        }
                    )
                    part_no += 1
                    buf = [p]
                    buf_len = len(p)
                else:
                    buf.append(p)
                    buf_len += len(p) + 2
            if buf:
                seq += 1
                suffix = f" (tiếp {part_no})" if part_no > 1 else ""
                chunks.append(
                    {
                        "id": f"{doc_id}_{seq}",
                        "docId": doc_id,
                        "heading": f"{cur_heading}{suffix}",
                        "level": cur_level,
                        "page": cur_page,
                        "text": "\n\n".join(buf),
                    }
                )
        cur_lines = []

    for line in lines:
        stripped = line.strip()
        page_m = re.match(r"^<!--\s*Page\s+(\d+)\s*-->$", stripped, re.I)
        if page_m:
            flush()
            cur_page = int(page_m.group(1))
            if cur_heading == "Mở đầu":
                cur_heading = f"Trang {cur_page}"
            continue

        head_m = re.match(r"^(#{1,3})\s+(.+)$", stripped)
        if head_m:
            # Skip table-of-contents bullet-only wrappers; split cleanly on real headings
            flush()
            cur_level = len(head_m.group(1))
            clean_h = re.sub(r"\*+", "", head_m.group(2)).strip()
            cur_heading = clean_h[:110]
            cur_lines.append(line)
            continue

        cur_lines.append(line)

    flush()
    return chunks


def build():
    drugs = load_json("drugs.json")
    pathogens = load_json("pathogens.json")
    syndromes = load_json("syndromes.json")
    synonyms = load_json("synonyms.json")
    tiers = load_json("tiers.json")
    learning = load_json("learning.json")
    pediatrics = load_json("pediatrics.json")

    md_files = sorted(DOCS_DIR.glob("*.md"))
    if not md_files:
        raise FileNotFoundError(f"No .md files found in {DOCS_DIR}")
    doc_stems = {p.stem for p in md_files}

    drug_ids = {d["id"] for d in drugs}
    target_ids = {t["id"] for t in learning.get("targets", [])}
    for d in drugs:
        if d.get("tier") not in (1, 2, 3, 4):
            raise ValueError(f"Drug {d['id']} has invalid or missing tier: {d.get('tier')}")
        ph = d.get("pharmacology")
        if not ph or ph.get("targetId") not in target_ids:
            raise ValueError(f"Drug {d['id']} has missing/invalid pharmacology targetId")
        for ds in d.get("dosingSources", []):
            if ds.get("docId") and ds["docId"] not in doc_stems:
                raise ValueError(f"Drug {d['id']} references unknown docId: {ds['docId']}")
    for t_obj in tiers.get("tiers", []):
        for organ_id, organ_data in t_obj.get("byOrgan", {}).items():
            for ref in organ_data.get("gramNegDrugs", []) + organ_data.get("gramPosOtherDrugs", []):
                if ref not in drug_ids:
                    raise ValueError(f"tiers.json tier {t_obj['level']} ({organ_id}) references unknown drug: {ref}")
    for cls in learning.get("classes", []):
        for ex in cls.get("examples", []):
            if ex.get("drugId") and ex["drugId"] not in drug_ids:
                raise ValueError(f"learning.json class {cls['id']} references unknown drug: {ex['drugId']}")
    for row in learning.get("spectrumMatrix", {}).get("rows", []):
        for did in row.get("drugIds", []):
            if did not in drug_ids:
                raise ValueError(f"learning.json matrix row {row['group']} references unknown drug: {did}")

    for syn in syndromes:
        for g in syn.get("guidelines", []):
            if g.get("docId") and g["docId"] not in doc_stems:
                raise ValueError(f"syndromes.json {syn['id']} references unknown docId: {g['docId']}")

    susp_keys = set(pediatrics.get("oralSuspensions", {}).keys())
    age_ids = {a["id"] for a in pediatrics.get("ageGroups", [])}
    for pd in pediatrics.get("diseases", []):
        for did in pd.get("drugLinks", []):
            if did not in drug_ids:
                raise ValueError(f"pediatrics.json {pd['id']} drugLinks references unknown drug: {did}")
        for ag in pd.get("ageGroups", []):
            if ag not in age_ids:
                raise ValueError(f"pediatrics.json {pd['id']} references unknown ageGroup: {ag}")
        for row in pd.get("pedDosing", []):
            if row.get("drugId") not in drug_ids:
                raise ValueError(f"pediatrics.json {pd['id']} pedDosing references unknown drug: {row.get('drugId')}")
            sk = row.get("suspensionKey")
            if sk and sk not in susp_keys:
                raise ValueError(f"pediatrics.json {pd['id']} references unknown suspensionKey: {sk}")
        for g in pd.get("guidelines", []):
            if g.get("docId") and g["docId"] not in doc_stems:
                raise ValueError(f"pediatrics.json {pd['id']} references unknown docId: {g['docId']}")

    docs_meta = []
    all_chunks = []

    for path in md_files:
        doc_id = path.stem
        raw = path.read_text(encoding="utf-8")
        cleaned = preprocess_markdown(doc_id, raw)
        doc_chunks = chunk_markdown(doc_id, cleaned)

        meta = DOC_META.get(doc_id)
        if meta:
            entry = {
                "id": doc_id,
                "filename": path.name,
                "title": meta["title"],
                "category": meta["category"],
                "year": meta["year"],
                "priority": meta["priority"],
                "description": meta["description"],
                "chunkCount": len(doc_chunks),
            }
        else:
            # Auto-detect title for newly dropped .md files
            first_h = re.search(r"^#\s+(.+)$", cleaned, re.M)
            title = first_h.group(1).strip() if first_h else doc_id
            entry = {
                "id": doc_id,
                "filename": path.name,
                "title": title,
                "category": "Tài liệu bổ sung",
                "year": 2026,
                "priority": 50,
                "description": f"Tài liệu bổ sung từ docs/{path.name}",
                "chunkCount": len(doc_chunks),
            }

        docs_meta.append(entry)
        all_chunks.extend(doc_chunks)

    docs_meta.sort(key=lambda d: (d["priority"], d["title"]))

    payload = {
        "drugs": drugs,
        "pathogens": pathogens,
        "syndromes": syndromes,
        "pediatrics": pediatrics,
        "synonyms": synonyms,
        "tiers": tiers,
        "learning": learning,
        "docs": docs_meta,
        "chunks": all_chunks,
    }

    json_str = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    json_str = json_str.replace("</", "<\\/").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")

    template = (APP_DIR / "template.html").read_text(encoding="utf-8")
    css = (APP_DIR / "styles.css").read_text(encoding="utf-8")
    js = (APP_DIR / "app.js").read_text(encoding="utf-8")

    # Replace placeholders safely without regex backslash side effects
    html = template.replace("/*__INLINE_CSS__*/", css)
    html = html.replace("/*__INLINE_DATA__*/", json_str)
    html = html.replace("/*__INLINE_JS__*/", js)

    OUT_HTML.write_text(html, encoding="utf-8")
    size_kb = OUT_HTML.stat().st_size / 1024

    print("=== BUILD SUCCESS ===")
    print(f"Output     : {OUT_HTML} ({size_kb:,.1f} KB)")
    print(f"Drugs      : {len(drugs)}")
    print(f"Tiers      : {len(tiers.get('tiers', []))}")
    print(f"Learn      : {len(learning.get('classes', []))} classes, {len(learning.get('flashcards', []))} flashcards, {len(learning.get('quiz', []))} quiz")
    print(f"Pathogens  : {len(pathogens)}")
    print(f"Syndromes  : {len(syndromes)} adult")
    print(f"Pediatrics : {len(pediatrics.get('diseases', []))} diseases")
    print(f"Synonyms   : {len(synonyms)} groups")
    print(f"Documents  : {len(docs_meta)}")
    print(f"Chunks     : {len(all_chunks)}")


if __name__ == "__main__":
    build()
