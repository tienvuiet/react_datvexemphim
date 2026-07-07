import { useEffect, useState } from 'react';

interface Movie {
  id: number;
  title: string;
  image: string;
  type: string;
  duration?: number;
}
interface Booking {
  id: number;
  user_id: number;
  showtime_id: number;
  total_seat: number;
  created_at: string;
}

interface Showtime {
  id: number;
  movie_id: number;
  day: string;
  time: string;
}
interface Payment {
  id: number;
  booking_id: number;
  payment_method: string;
  payment_status: string;
  payment_time: string
  transaction_id: string;
  amount: number;
}
export default function HistoryPayment() {

  const [movies, setMovies] = useState<Movie[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [showtimes, setShowtimes] = useState<Showtime[]>([])
  const [payments, setPayments] = useState<Payment[]>([])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const Base_url = 'http://localhost:8080'
        const [moviesRes, bookingsRes, showtimeRes, paymentsRes, bookingSeatRes] = await Promise.all([
          fetch(`${Base_url}/movies`),
          fetch(`${Base_url}/bookings`),
          fetch(`${Base_url}/showtimes`),
          fetch(`${Base_url}/payments`),
          fetch(`${Base_url}/booking_seat`)

        ])
        const [moviesData, bookingsData, showtimesData, paymentsData] = await Promise.all([
          moviesRes.json(),
          bookingsRes.json(),
          showtimeRes.json(),
          paymentsRes.json(),
          bookingSeatRes.json()
        ])
        setMovies(moviesData)
        setBookings(bookingsData)
        setShowtimes(showtimesData)
        setPayments(paymentsData)

      } catch (error) {
        console.log("Lỗi tải dữ liệu : ", error);

      }

    }
    fetchData()
  }, [])
  const currentUser = JSON.parse(
    localStorage.getItem("currentUser") || "{}"
  );

  const idUser = Number(currentUser.id);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("vi-VN");

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString("vi-VN");

  const bookingHistory = bookings.filter((pay) => pay.user_id === idUser)
  const paymentHistory = payments.filter((p) => bookingHistory.some((b) => b.id === p.booking_id))
  const transaction = paymentHistory.map((payment) => {
    const booking = bookings.find((b) => b.id === payment.booking_id)
    const showtime = showtimes.find((st) => st.id === booking?.showtime_id)
    const movie = movies.find((mo) => mo.id === showtime?.movie_id)
    return {
      trasactionDate: payment.payment_time ,
      movieName: movie?.title,
      showtime: `${showtime?.day} ${showtime?.time}`,
      transaction_id: payment.transaction_id,
      amount: payment.amount
    }
  })
  // console.log("bookings", bookings)
  // console.log("payments", payments)
  // console.log("bookingHistory", bookingHistory)
  // console.log("paymentHistory", paymentHistory)
  // console.log("transaction", transaction)
  console.log(
    movies.map(m => m.id)
  )



  return (
    <div className="w-full bg-gray-900 rounded-lg border border-gray-700 p-6">
      <div className="grid grid-cols-5 gap-4 pb-4 border-b border-gray-700">
        <div className="text-gray-300 font-medium">Ngày giao dịch</div>
        <div className="text-gray-300 font-medium">Tên phim</div>
        <div className="text-gray-300 font-medium">Giờ đặt</div>
        <div className="text-gray-300 font-medium">Mã giao dịch</div>
        <div className="text-gray-300 font-medium">Số tiền</div>
      </div>

      {transaction.length === 0 ? (
        <div className="flex items-center justify-center py-16">
          <p className="text-gray-500 text-center">Không có dữ liệu</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-700">
          {transaction.map((t, i) => (
            <div key={i} className="grid grid-cols-5 gap-4 py-4">
              <div className="text-gray-300">{formatDate(t.trasactionDate)}</div>
              <div className="text-gray-300">{t.movieName}</div>
              <div className="text-gray-300">{formatTime(t.showtime)}</div>
              <div className="text-gray-300">{t.transaction_id}</div>
              <div className="text-gray-300">{t.amount}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}