import React, { useEffect, useMemo, useState } from "react";
import { DollarSign, Plus, Search, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import styles from "./TicketPriceManager.module.scss";

const API_URL = "http://localhost:8080/ticket_prices";

/* ================== TIME SLOTS ================== */
const TIME_SLOTS = [
  { label: "Trước 12h", start: "00:00", end: "12:00" },
  { label: "Từ 12:00 đến trước 17:00", start: "12:00", end: "17:00" },
  { label: "Từ 17:00 đến trước 23:00", start: "17:00", end: "23:00" },
  { label: "Từ 23:00", start: "23:00", end: "23:59" },
];

/* ================== TYPES ================== */
type TicketPriceDB = {
  id: number;
  type_seat: "STANDARD" | "VIP" | "SWEETBOX" | string;
  type_movie: "2D" | "3D" | string;
  price: number;
  day_type: 0 | 1;
  start_time: string;
  end_time: string;
};

/* ================== HELPERS ================== */
const seatLabel = (v: string) => {
  switch (v) {
    case "STANDARD":
      return "Ghế thường";
    case "VIP":
      return "Ghế VIP";
    case "SWEETBOX":
      return "Ghế đôi (Sweetbox)";
    default:
      return v;
  }
};

const dayTypeLabel = (v: number) =>
  v === 0 ? "T2 → T5" : "T6, T7, CN & Lễ";

const timeRangeLabel = (start: string, end: string) => {
  const slot = TIME_SLOTS.find(
    (s) => s.start === start && s.end === end
  );
  return slot ? slot.label : `${start} - ${end}`;
};

/* ================== COMPONENT ================== */
export default function TicketPriceManager() {
  const [prices, setPrices] = useState<TicketPriceDB[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const [modalData, setModalData] = useState<TicketPriceDB | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  /* ================== LOAD ================== */
  useEffect(() => {
    const id = toast.loading("Đang tải dữ liệu...");
    fetch(API_URL)
      .then((res) => res.json())
      .then((data: TicketPriceDB[]) => {
        setPrices(Array.isArray(data) ? data : []);
        toast.success("Tải thành công", { id });
      })
      .catch(() => toast.error("Lỗi tải dữ liệu", { id }));
  }, []);

  /* ================== FILTER ================== */
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prices
      .filter(
        (p) =>
          seatLabel(p.type_seat).toLowerCase().includes(q) ||
          p.type_movie.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (a.type_movie !== b.type_movie)
          return a.type_movie.localeCompare(b.type_movie);
        if (a.day_type !== b.day_type)
          return a.day_type - b.day_type;
        return a.start_time.localeCompare(b.start_time);
      });
  }, [prices, search]);

  const paginated = filtered.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  /* ================== MODAL ================== */
  const openModal = (item?: TicketPriceDB) => {
    if (item) {
      setModalData({ ...item });
    } else {
      setModalData({
        id: Date.now(),
        type_seat: "STANDARD",
        type_movie: "2D",
        day_type: 0,
        start_time: TIME_SLOTS[0].start,
        end_time: TIME_SLOTS[0].end,
        price: 0,
      });
    }
    setIsModalOpen(true);
  };

  /* ================== SAVE ================== */
  const savePrice = async () => {
    if (!modalData) return;
    if (modalData.price <= 0)
      return toast.error("Giá phải > 0");

    const exists = prices.some((p) => p.id === modalData.id);
    const loading = toast.loading(
      exists ? "Đang cập nhật..." : "Đang thêm..."
    );

    try {
      if (exists) {
        await fetch(`${API_URL}/${modalData.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(modalData),
        });
        setPrices((p) =>
          p.map((x) => (x.id === modalData.id ? modalData : x))
        );
      } else {
        const { id, ...payload } = modalData;
        const res = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const created = await res.json();
        setPrices((p) => [...p, created]);
      }

      toast.success("Lưu thành công");
      setIsModalOpen(false);
    } catch {
      toast.error("Có lỗi xảy ra");
    } finally {
      toast.dismiss(loading);
    }
  };

  /* ================== DELETE (TOAST CONFIRM) ================== */
  const deletePrice = (id: number) => {
    toast.custom(
      (t) => (
        <div className={styles.toastConfirm}>
          <div className={styles.toastTitle}>
            Xóa giá vé?
          </div>
          <div className={styles.toastDesc}>
            Hành động này không thể hoàn tác.
          </div>

          <div className={styles.toastActions}>
            <button
              className={styles.toastCancel}
              onClick={() => toast.dismiss(t.id)}
            >
              Hủy
            </button>

            <button
              className={styles.toastDelete}
              onClick={async () => {
                toast.dismiss(t.id);
                const loading = toast.loading("Đang xóa...");

                try {
                  const res = await fetch(
                    `${API_URL}/${id}`,
                    { method: "DELETE" }
                  );
                  if (!res.ok)
                    throw new Error("DELETE failed");

                  setPrices((prev) =>
                    prev.filter((p) => p.id !== id)
                  );
                  toast.success("Đã xóa giá vé");
                } catch (e) {
                  console.error(e);
                  toast.error("Xóa thất bại");
                } finally {
                  toast.dismiss(loading);
                }
              }}
            >
              Xóa
            </button>
          </div>
        </div>
      ),
      { duration: 8000 }
    );
  };

  /* ================== RENDER ================== */
  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <h2>
          <DollarSign /> Quản lý giá vé
        </h2>
        <button onClick={() => openModal()}>
          <Plus /> Thêm giá vé
        </button>
      </div>

      <input
        placeholder="Tìm kiếm..."
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
      />

      <table className={styles.table}>
        <thead>
          <tr>
            <th>Ghế</th>
            <th>Định dạng</th>
            <th>Ngày</th>
            <th>Khung giờ</th>
            <th>Giá</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {paginated.map((p) => (
            <tr key={p.id}>
              <td>{seatLabel(p.type_seat)}</td>
              <td>{p.type_movie}</td>
              <td>{dayTypeLabel(p.day_type)}</td>
              <td>
                {timeRangeLabel(p.start_time, p.end_time)}
              </td>
              <td>{p.price.toLocaleString()}đ</td>
              <td>
                <button onClick={() => openModal(p)}>
                  <Pencil />
                </button>
                <button onClick={() => deletePrice(p.id)}>
                  <Trash2 />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* ================== MODAL ================== */}
      {isModalOpen && modalData && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3 className={styles.modalTitle}>
              {prices.some((p) => p.id === modalData.id) ? "Sửa" : "Thêm"} giá vé
            </h3>

            <div className={styles.form}>
              {/* ===== Loại ghế ===== */}
              <div className={styles.field}>
                <label className={styles.label}>Loại ghế</label>
                <select
                  className={styles.input}
                  value={modalData.type_seat}
                  onChange={(e) =>
                    setModalData({ ...modalData, type_seat: e.target.value })
                  }
                >
                  <option value="STANDARD">Ghế thường</option>
                  <option value="VIP">Ghế VIP</option>
                  <option value="SWEETBOX">Ghế đôi (Sweetbox)</option>
                </select>
              </div>

              {/* ===== Định dạng ===== */}
              <div className={styles.field}>
                <label className={styles.label}>Định dạng</label>
                <select
                  className={styles.input}
                  value={modalData.type_movie}
                  onChange={(e) =>
                    setModalData({ ...modalData, type_movie: e.target.value })
                  }
                >
                  <option value="2D">2D</option>
                  <option value="3D">3D</option>
                </select>
              </div>

              {/* ===== Ngày áp dụng ===== */}
              <div className={styles.field}>
                <label className={styles.label}>Ngày áp dụng</label>
                <select
                  className={styles.input}
                  value={modalData.day_type}
                  onChange={(e) =>
                    setModalData({
                      ...modalData,
                      day_type: Number(e.target.value) as 0 | 1,
                    })
                  }
                >
                  <option value={0}>T2 → T5</option>
                  <option value={1}>T6, T7, CN & Lễ</option>
                </select>
              </div>

              {/* ===== Khung giờ ===== */}
              <div className={styles.field}>
                <label className={styles.label}>Khung giờ</label>
                <select
                  className={styles.input}
                  value={`${modalData.start_time}-${modalData.end_time}`}
                  onChange={(e) => {
                    const [start, end] = e.target.value.split("-");
                    setModalData({
                      ...modalData,
                      start_time: start,
                      end_time: end,
                    });
                  }}
                >
                  {TIME_SLOTS.map((s) => (
                    <option key={s.label} value={`${s.start}-${s.end}`}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* ===== Giá ===== */}
              <div className={styles.field}>
                <label className={styles.label}>Giá (VNĐ)</label>
                <input
                  type="number"
                  className={styles.input}
                  placeholder="Nhập giá..."
                  value={modalData.price === 0 ? "" : modalData.price}
                  onChange={(e) =>
                    setModalData({
                      ...modalData,
                      price: Number(e.target.value) || 0,
                    })
                  }
                />
              </div>
            </div>

            <div className={styles.modalActions}>
              <button
                className={styles.cancelBtn}
                onClick={() => setIsModalOpen(false)}
              >
                Hủy
              </button>
              <button className={styles.saveBtn} onClick={savePrice}>
                Lưu
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}


