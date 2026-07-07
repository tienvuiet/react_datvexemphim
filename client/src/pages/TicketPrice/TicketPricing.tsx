import { useEffect, useMemo, useState } from "react";
import styles from "./TicketPricing.module.scss";

/* ===== SLOT CỐ ĐỊNH (ĐỒNG BỘ ADMIN) ===== */
const TIME_SLOTS = [
  {
    key: "00:00-12:00",
    start: "00:00",
    end: "12:00",
    time: "Trước 12h",
    description: "Before 12PM",
  },
  {
    key: "12:00-17:00",
    start: "12:00",
    end: "17:00",
    time: "Từ 12h00 đến trước 17h00",
    description: "From 12PM to before 5PM",
  },
  {
    key: "17:00-23:00",
    start: "17:00",
    end: "23:00",
    time: "Từ 17h00 đến trước 23h00",
    description: "From 5PM to before 11PM",
  },
  {
    key: "23:00-23:59",
    start: "23:00",
    end: "23:59",
    time: "Từ 23h00",
    description: "From 11PM",
  },
];

type SeatKey = "standard" | "vip" | "sweetbox";

type TicketPriceRow = {
  id: number;
  type_seat: string;
  type_movie: "2D" | "3D";
  price: number;
  day_type: 0 | 1;
  start_time: string;
  end_time: string;
};

type PriceData = Record<SeatKey, string>;

type SlotView = {
  key: string;
  time: string;
  description: string;
  weekday: PriceData;
  weekend: PriceData;
};

const API_URL = "http://localhost:8080/ticket_prices";

const emptyPrice = (): PriceData => ({
  standard: "-",
  vip: "-",
  sweetbox: "-",
});

const moneyVN = (n?: number) =>
  typeof n === "number"
    ? `${new Intl.NumberFormat("vi-VN").format(n)}đ`
    : "-";

const normalizeSeat = (raw: string): SeatKey | null => {
  const v = (raw || "").toUpperCase();
  if (v === "STANDARD") return "standard";
  if (v === "VIP") return "vip";
  if (v === "SWEETBOX" || v === "COUPLE") return "sweetbox";
  return null;
};

export default function TicketPricing() {
  const [rows, setRows] = useState<TicketPriceRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(API_URL)
      .then((r) => r.json())
      .then((d) => setRows(Array.isArray(d) ? d : []))
      .finally(() => setLoading(false));
  }, []);

  const buildSlots = (movie: "2D" | "3D"): SlotView[] =>
    TIME_SLOTS.map((slot) => {
      const view: SlotView = {
        key: slot.key,
        time: slot.time,
        description: slot.description,
        weekday: emptyPrice(),
        weekend: emptyPrice(),
      };

      rows
        .filter(
          (r) =>
            r.type_movie === movie &&
            r.start_time === slot.start &&
            r.end_time === slot.end
        )
        .forEach((r) => {
          const seat = normalizeSeat(r.type_seat);
          if (!seat) return;
          const target = r.day_type === 1 ? "weekend" : "weekday";
          view[target][seat] = moneyVN(r.price);
        });

      return view;
    });

  const slots2D = useMemo(() => buildSlots("2D"), [rows]);
  const slots3D = useMemo(() => buildSlots("3D"), [rows]);

  return (
    <div className={styles["ticket-pricing"]}>
      <div className={styles["ticket-pricing__container"]}>
        <h1 className={styles["ticket-pricing__title"]}>Giá vé</h1>

        {loading && <p>Đang tải dữ liệu...</p>}

        <Section title="1. GIÁ VÉ XEM PHIM 2D" slots={slots2D} />
        <Section title="2. GIÁ VÉ XEM PHIM 3D" slots={slots3D} />
      </div>
    </div>
  );
}

function Section({ title, slots }: { title: string; slots: SlotView[] }) {
  return (
    <section className={styles["ticket-pricing__section"]}>
      <h2 className={styles["ticket-pricing__section-title"]}>{title}</h2>

      <div className={styles["ticket-pricing__table-wrapper"]}>
        <table className={styles["ticket-pricing__table"]}>
          <thead>
            <tr>
              <th
                rowSpan={2}
                className={`${styles["ticket-pricing__th"]} ${styles["ticket-pricing__th--time"]}`}
              >
                Thời gian
              </th>

              <th
                colSpan={3}
                className={`${styles["ticket-pricing__th"]} ${styles["ticket-pricing__th--weekday"]}`}
              >
                T2 → T5
              </th>

              <th
                colSpan={3}
                className={`${styles["ticket-pricing__th"]} ${styles["ticket-pricing__th--weekend"]}`}
              >
                T6, T7, CN & Lễ
              </th>
            </tr>

            <tr>
              <th className={styles["ticket-pricing__th"]}>Thường</th>
              <th className={`${styles["ticket-pricing__th"]} ${styles["ticket-pricing__th--vip"]}`}>VIP</th>
              <th className={`${styles["ticket-pricing__th"]} ${styles["ticket-pricing__th--sweetbox"]}`}>Sweetbox</th>

              <th className={styles["ticket-pricing__th"]}>Thường</th>
              <th className={`${styles["ticket-pricing__th"]} ${styles["ticket-pricing__th--vip"]}`}>VIP</th>
              <th className={`${styles["ticket-pricing__th"]} ${styles["ticket-pricing__th--sweetbox"]}`}>Sweetbox</th>
            </tr>
          </thead>

          <tbody>
            {slots.map((s) => (
              <tr key={s.key}>
                <td className={`${styles["ticket-pricing__td"]} ${styles["ticket-pricing__td--time"]}`}>
                  <strong>{s.time}</strong>
                  <span className={styles["ticket-pricing__td-sub"]}>
                    {s.description}
                  </span>
                </td>

                <td className={styles["ticket-pricing__td"]}>{s.weekday.standard}</td>
                <td className={`${styles["ticket-pricing__td"]} ${styles["ticket-pricing__td--vip"]}`}>
                  {s.weekday.vip}
                </td>
                <td className={`${styles["ticket-pricing__td"]} ${styles["ticket-pricing__td--sweetbox"]}`}>
                  {s.weekday.sweetbox}
                </td>

                <td className={styles["ticket-pricing__td"]}>{s.weekend.standard}</td>
                <td className={`${styles["ticket-pricing__td"]} ${styles["ticket-pricing__td--vip"]}`}>
                  {s.weekend.vip}
                </td>
                <td className={`${styles["ticket-pricing__td"]} ${styles["ticket-pricing__td--sweetbox"]}`}>
                  {s.weekend.sweetbox}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
