import { useEffect, useState } from 'react';
import styles from '../../pages/MovieDetail/MovieDetail.module.scss';
import { X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
interface TicketPrice {
    id: number;
    type_seat: 'STANDARD' | 'VIP' | 'DOUBLE';
    type_movie: '2D' | '3D';
    day_type: 0 | 1;
    start_time: string;
    end_time: string;
    price: number;
}
interface Props {
    time: string;
    movie: any;
    day: string | null,
    showtimeId: number;
    ticketPrices: TicketPrice[]
    onBack: () => void;
}


export default function SeatSelection({ time, movie, day, showtimeId, ticketPrices, onBack }: Props) {
    const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
    const [soldSeats, setSoldSeats] = useState<string[]>([]);
    const [timeLeft, setTimeLeft] = useState(30);
    const navigate = useNavigate()

    const seatLayout = {
        A: { seats: 14, type: 'normal', start: 1 },
        B: { seats: 14, type: 'normal', start: 1 },
        C: { seats: 14, type: 'normal', start: 1 },
        D: { seats: 14, type: 'vip', start: 1 },
        E: { seats: 14, type: 'vip', start: 1 },
        F: { seats: 14, type: 'vip', start: 1 },
        G: { seats: 14, type: 'vip', start: 1 },
        H: { seats: 14, type: 'vip', start: 1 },
        I: { seats: 14, type: 'vip', start: 1 },
        J: { seats: 14, type: 'normal', start: 1 },
        K: { seats: 12, type: 'double', start: 1 }
    };

    const SEAT_TYPE_MAP: Record<string, 'STANDARD' | 'VIP' | 'DOUBLE'> = {
        normal: 'STANDARD',
        vip: 'VIP',
        double: 'DOUBLE'
    };
    const isTimeInRange = (current: string, start: string, end: string) => {
        const toMinutes = (t: string) => {
            const [h, m] = t.split(':').map(Number);
            return h * 60 + m;
        };

        const cur = toMinutes(current);
        const s = toMinutes(start);
        const e = toMinutes(end);

        if (s > e) {
            // qua đêm
            return cur >= s || cur < e;
        }

        return cur >= s && cur < e;
    };
    const getSeatPrice = (seatId: string) => {
        const row = seatId[0];
        const rowConfig = seatLayout[row as keyof typeof seatLayout];
        if (!rowConfig) return 0;

        const seatType = SEAT_TYPE_MAP[rowConfig.type];

        const dayType = (() => {
            if (!day) return 0;

            const date = new Date(day);
            if (isNaN(date.getTime())) return 0;

            const d = date.getDay();
            // Thứ 6 (5), Thứ 7 (6), Chủ nhật (0) là cuối tuần
            return d === 0 || d === 5 || d === 6 ? 1 : 0;
        })();

        console.log("seatType", seatType);
        console.log("movieType", movie.type);
        console.log("daytype", dayType);






        const priceConfig = ticketPrices.find(tp =>
            tp.type_seat === seatType &&

            tp.type_movie === movie.type &&
            tp.day_type === dayType &&
            isTimeInRange(time, tp.start_time, tp.end_time)
        );

        return priceConfig?.price ?? 0;
    };


    useEffect(() => {
        const fetchSoldSeats = async () => {
            const res = await axios.get(
                `http://localhost:8080/booking_seat?showtime_id=${showtimeId}`
            );

            setSoldSeats(res.data.map((s: any) => s.seat_number));
        };

        fetchSoldSeats();
    }, [showtimeId]);

    useEffect(() => {
        if (timeLeft <= 0) {
            navigate('/');
            return;
        }

        const timer = setInterval(() => {
            setTimeLeft(prev => prev - 1);
        }, 1000);

        return () => clearInterval(timer);
    }, [timeLeft, navigate]);
    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m.toString().padStart(2, '0')}:${s
            .toString()
            .padStart(2, '0')}`;
    };

    const toggleSeat = (seatId: string, seatType: string, isSold: boolean) => {
        if (isSold) return;

        setSelectedSeats(prev => {
            if (prev.includes(seatId)) {
                return prev.filter(id => id !== seatId);
            } else {
                return [...prev, seatId];
            }
        });
    };

    const calculateTotal = () => {
        return selectedSeats.reduce((total, seatId) => {
            return total + getSeatPrice(seatId);
        }, 0);
    };


    const formatCurrency = (amount: number) => {
        return amount.toLocaleString('vi-VN') + 'đ';
    };
    return (
        <div className={styles.seatWrapper}>
            <div className={styles.topBar}>
                <div className={styles.showtime}>
                    Giờ chiếu: <span>{time}</span>
                </div>
                <div className={`${styles.countdown} ${styles.desktop}`}>
                    Thời gian chọn ghế: <span>{formatTime(timeLeft)}</span>
                </div>


                <p className={`${styles.countdown} ${styles.mobile}`}>
                    {formatTime(timeLeft)}
                </p>

            </div>

            <div className={styles.screenBox}>
                <img
                    src="https://chieuphimquocgia.com.vn/_next/image?url=%2Fimages%2Fscreen.png&w=1920&q=75"
                    alt="screen"
                />
            </div>

            {/* ROOM TITLE */}
            <div className={styles.roomTitle}>Phòng chiếu số 7</div>

            {/* SEATS */}
            <div className={styles.seatContainer}>
                {Object.entries(seatLayout).map(([letter, config]) => (
                    //object.entries là lấy toàn bộ key, value
                    <div key={letter} className={styles.seatRow}>
                        <div className={styles.rowLabel}>{letter}</div>

                        <div
                            className={styles.seats}
                            style={{ gridTemplateColumns: `repeat(${config.seats}, 1fr)` }}
                        >
                            {[...Array(config.seats)].map((_, i) => {
                                const seatNum = i + config.start;
                                const seatId = `${letter}${seatNum}`;
                                const isSold = soldSeats.includes(seatId);

                                const isSelected = selectedSeats.includes(seatId);

                                return (
                                    <div
                                        key={i}
                                        className={`${styles.seat} ${styles[config.type]} ${isSold ? styles.sold : ''
                                            } ${isSelected ? styles.chosen : ''}`}
                                        onClick={() => toggleSeat(seatId, config.type, isSold)}
                                    >
                                        {isSold ? (
                                            <X size={16} strokeWidth={3} className={styles.soldIcon} />
                                        ) : (
                                            <span>{seatId}</span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        <div className={styles.rowLabel}>{letter}</div>
                    </div>
                ))}
            </div>

            {/* LEGEND */}
            <div className={styles.legend}>
                <div className={styles.legendItem}>
                    <div className={`${styles.box} ${styles.sold}`}></div> Đã đặt
                </div>
                <div className={styles.legendItem}>
                    <div className={`${styles.box} ${styles.chosen}`}></div> Ghế bạn chọn
                </div>
                <div className={styles.legendItem}>
                    <div className={`${styles.box} ${styles.normal}`}></div> Ghế thường
                </div>
                <div className={styles.legendItem}>
                    <div className={`${styles.box} ${styles.vip}`}></div> Ghế VIP
                </div>
                <div className={styles.legendItem}>
                    <div className={`${styles.box} ${styles.double}`}></div> Ghế đôi
                </div>
            </div>
            <div className={styles.summaryBar}>
                <div>
                    <p>
                        Ghế đã chọn: <span className={styles.bold}>{selectedSeats.join(', ') || 'Chưa chọn'}</span>
                    </p>
                    <p>
                        Tổng tiền: <span className={styles.bold}>{formatCurrency(calculateTotal())}</span>
                    </p>
                </div>

                <div className={styles.actions}>
                    <button
                        className={styles.backBtn}
                        onClick={onBack}
                    >
                        Quay lại
                    </button>
                    <button
                        className={styles.payBtn}
                        disabled={selectedSeats.length === 0}
                        onClick={() => {
                            navigate("/payment", {
                                state: {
                                    movie,
                                    day,
                                    time,
                                    seats: selectedSeats,
                                    total: calculateTotal(),
                                    showtimeId
                                },
                            });
                        }}


                    >
                        Thanh toán
                    </button>
                </div>
            </div>
        </div>
    );
}


