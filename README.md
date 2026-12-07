# Hệ Thống Tra Cứu & Kho Tài Liệu Hướng Dẫn Sử Dụng Kháng Sinh (Quốc tế & Việt Nam)

Kho lưu trữ các tài liệu hướng dẫn sử dụng kháng sinh mới nhất và thông dụng nhất trên thế giới và tại Việt Nam, đã được tải về (`raw/`), chuyển đổi sang Markdown (`docs/`), và đóng gói thành **ứng dụng tra cứu offline 1 file HTML duy nhất** ([`index.html`](index.html)).

## 0. Sử dụng Hệ thống Tra cứu Kháng sinh Offline ([`index.html`](index.html))

- **Mở trực tiếp offline hoặc trên điện thoại:** Mở [`index.html`](index.html) bằng trình duyệt hoặc qua GitHub Pages. Tối ưu giao diện cảm ứng một tay trên điện thoại (Bottom Navigation Bar, tách màn hình Danh sách ↔ Chi tiết, bảng chỉnh thận dọc 2 cột, hỗ trợ **"Thêm vào màn hình chính" trên iPhone**).
- **Tính năng chính:**
  - **Thuốc & Liều dùng (49 kháng sinh):** Đối chiếu liều IDSA 2026 vs VNACCM 2020 vs BV Bệnh Nhiệt đới, gắn nhãn **Bậc 1–4**, **WHO AWaRe** (`Access`/`Watch`/`Reserve`) và **Bộ Y tế QĐ 5631/2115** (`Nhóm 1`/`Nhóm 2`), bảng chỉnh liều suy thận và điểm gãy nhạy cảm **CLSI 2026**.
  - **Phân bậc Kháng sinh (4 Bậc):** Sơ đồ leo thang từ Cộng đồng (Bậc 1) → Phủ ESBL (Bậc 2) → Phổ rộng ICU (Bậc 3) → Cứu cánh siêu kháng (Bậc 4), lọc theo 6 hệ cơ quan kèm Checklist 5 bước kiểm tra trước khi leo thang.
  - **Vi khuẩn đa kháng (8 tác nhân):** ESBL-E, AmpC-E, CRE (KPC / NDM / OXA-48), DTR *P. aeruginosa*, CRAB, *S. maltophilia*, MRSA, VRE.
  - **Bệnh lý & Phác đồ (8 hội chứng):** Sắp xếp nguồn mới nhất ở trên kèm cảnh báo niên đại rõ ràng với BYT QĐ 708/2015.
  - **Máy tính CrCl / eGFR / IBW:** Hỗ trợ `µmol/L` và `mg/dL` (Cockcroft-Gault & CKD-EPI 2021), áp dụng trực tiếp để tự động highlight mức liều chỉnh thận phù hợp trên toàn hệ thống.
  - **Học Kháng sinh (`🎓 Học KS`):** Chế độ học tập trực quan gồm: **Sơ đồ tế bào vi khuẩn SVG tương tác** (5 đích tác động + PK/PD + Diệt khuẩn/Kìm khuẩn), **14 phân nhóm kháng sinh & mẹo nhớ** + bảng so sánh 5 thế hệ Cephalosporin, **Ma trận phổ tác dụng** (18 nhóm × 9 nhóm vi khuẩn, bấm lọc theo tác nhân), cùng **36 Flashcards** (lưu tiến độ) và **Trắc nghiệm 32 câu** kèm giải thích chi tiết.
  - **Tìm kiếm toàn văn & Trình đọc tài liệu gốc:** Tìm không dấu + tự động mở rộng đồng nghĩa Việt ↔ Anh trên toàn bộ 11 tài liệu (821 phân đoạn), có chế độ **Ban ngày / Trực đêm** (`Dark Mode`), phím tắt `Ctrl+K` hoặc `/`, và **Bookmarks**.
- **Cập nhật thêm tài liệu mới:** Đặt file `.md` mới vào thư mục `docs/` (hoặc cập nhật JSON trong `data/`) rồi chạy lại lệnh:
  ```bash
  python3 build.py
  ```
  Script [`build.py`](build.py) sẽ tự động nạp tài liệu mới vào chỉ mục tìm kiếm và xuất lại file [`index.html`](index.html).

---

## 1. Tài liệu Quốc tế

### IDSA (Infectious Diseases Society of America) – Bản mới nhất 2026
| Tài liệu | File Markdown | Dung lượng |
|---|---|---|
| **IDSA 2026 Guidance on the Treatment of Antimicrobial-Resistant Gram-Negative Infections** (Toàn văn) | [`docs/IDSA_2026_AMR_Guidance.md`](docs/IDSA_2026_AMR_Guidance.md) | 199 KB |
| **Table 1:** Gợi ý liều dùng kháng sinh ở người lớn (AMR) | [`docs/IDSA_2026_AMR_Table1_Dosing.md`](docs/IDSA_2026_AMR_Table1_Dosing.md) | 6.6 KB |
| **Table 2:** Điểm gãy nhạy cảm CLSI 2026 | [`docs/IDSA_2026_AMR_Table2_Breakpoints.md`](docs/IDSA_2026_AMR_Table2_Breakpoints.md) | 2.8 KB |
| **Supplemental Material:** Tài liệu bổ sung 2026 | [`docs/IDSA_2026_AMR_Supplemental.md`](docs/IDSA_2026_AMR_Supplemental.md) | 14 KB |

### WHO AWaRe (Tổ chức Y tế Thế giới) – Các bản cập nhật 2024–2025
| Tài liệu | File Markdown | Dung lượng |
|---|---|---|
| **Cập nhật Nhiễm khuẩn ở trẻ em (2024)** – *Infections in Children* | [`docs/WHO_AWaRe_Update_Children_2024.md`](docs/WHO_AWaRe_Update_Children_2024.md) | 16 KB |
| **Cập nhật Viêm màng não (2025)** – *Meningitis* | [`docs/WHO_AWaRe_Update_Meningitis_2025.md`](docs/WHO_AWaRe_Update_Meningitis_2025.md) | 13 KB |
| **Cập nhật Nhiễm khuẩn lây truyền qua đường tình dục (2024)** – *STI* | [`docs/WHO_AWaRe_Update_STI_2024.md`](docs/WHO_AWaRe_Update_STI_2024.md) | 9.0 KB |

---

## 2. Tài liệu Việt Nam

| Tài liệu | File Markdown | Dung lượng |
|---|---|---|
| **Bộ Y tế – Quyết định 708/QĐ-BYT (2015):** Hướng dẫn sử dụng kháng sinh (333 trang) | [`docs/VN_BYT_QD708_2015_Huong_dan_su_dung_khang_sinh.md`](docs/VN_BYT_QD708_2015_Huong_dan_su_dung_khang_sinh.md) | 625 KB |
| **Bộ Y tế – Quyết định 2115/QĐ-BYT (2023):** Sổ tay hướng dẫn thực hiện chương trình quản lý sử dụng kháng sinh (81 trang) | [`docs/VN_BYT_QD2115_2023_So_tay_QLSD_khang_sinh.md`](docs/VN_BYT_QD2115_2023_So_tay_QLSD_khang_sinh.md) | 193 KB |
| **Bệnh viện Bệnh Nhiệt đới TP.HCM:** Sổ tay Hướng dẫn Sử dụng Kháng sinh (9 chuyên mục, cập nhật liên tục) | [`docs/VN_BV_Benh_Nhiet_Doi_So_tay_Khang_sinh.md`](docs/VN_BV_Benh_Nhiet_Doi_So_tay_Khang_sinh.md) | 133 KB |
| **Hội Hồi sức Cấp cứu và Chống độc VN (2020):** Hướng dẫn chung sử dụng kháng sinh (27 trang) | [`docs/VN_VNACCM_2020_Huong_dan_chung_su_dung_khang_sinh.md`](docs/VN_VNACCM_2020_Huong_dan_chung_su_dung_khang_sinh.md) | 71 KB |

---

## 3. Cách tìm kiếm nhanh

Bạn có thể tìm kiếm trên toàn bộ thư mục `docs/` bằng dòng lệnh (`rg` hoặc `grep`):

```bash
# Tìm phác đồ cho CRE hoặc ceftazidime-avibactam
rg -n -i "ceftazidime-avibactam|CRE" docs/

# Tìm liều dùng meropenem
rg -n -i "meropenem" docs/
```

---

## 4. Ghi chú các tài liệu cần tải thủ công (nếu cần)
- **The WHO AWaRe Antibiotic Book (2022 – 697 trang)** & **WHO AWaRe Classification 2025**: Máy chủ `iris.who.int` trả về lỗi `403 Forbidden` khi tải tự động. Bạn có thể tải trực tiếp bằng trình duyệt tại [WHO AWaRe Antibiotic Book](https://www.who.int/publications/i/item/9789240062382) và [WHO AWaRe Classification 2025](https://www.who.int/publications/i/item/B09489).
- **Sanford Guide** & **Johns Hopkins ABX Guide**: Là tài liệu thương mại yêu cầu tài khoản trả phí.