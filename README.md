# christmas gift 🎀

Một trang Giáng sinh màu hồng pastel, có một món quà "bất ngờ" đang chờ bạn.

## Có gì trong này?

- **Giao diện pastel pink**: nền gradient hồng–tím–mint, đèn dây phát sáng lơ lửng, tuyết rơi và sparkle vẽ trên canvas, thẻ kính mờ (glassmorphism), hộp quà SVG có nơ và tag trái tim.
- **Hai lựa chọn Yes / No** cho câu hỏi *"Bạn có nhận món quà không?"*
  - **Yes**: hiện màn hình "Đang mở quà…" với thanh tiến trình, rồi mở video jumpscare toàn màn hình kèm âm thanh.
  - **No**: nút "No" rất nhút nhát — cứ bấm là nó né rồi teo nhỏ dần, kèm vài câu trêu; sau 6 lần thì nó "trốn mất", chỉ còn lại Yes. Ai dùng bàn phím (Tab tới No rồi Enter) sẽ được một lối thoát nhẹ nhàng: màn hình "Không nhận cũng không sao" và có thể đổi ý.
- **Nhạc nền music-box**: giai điệu *Jingle Bells* được tổng hợp bằng Web Audio API (không cần file nhạc), có nút bật/tắt ở góc phải.
- **Màn hình kết thúc**: "Merry Christmas!" sau jumpscare, có nút xem lại hoặc về lại trang. Video có nút "bỏ qua" hiện nhẹ sau 4 giây và phím `Esc` để thoát.
- **Tối ưu điện thoại**, tôn trọng `prefers-reduced-motion`, font tự host (không phụ thuộc Google Fonts).

## Cấu trúc

```
index.html              trang chính
styles.css              giao diện pastel + animation
script.js               tuyết, đèn, nhạc, xử lý Yes/No, jumpscare
assets/
  jumpscare.mp4         video jumpscare (15.9s, có tiếng)
  og-image.jpg          ảnh xem trước khi chia sẻ link
  fonts/                Quicksand + Dancing Script (woff2, OFL)
```

## Chạy thử

Mở trực tiếp `index.html` trong trình duyệt, hoặc chạy một static server:

```bash
python -m http.server 8080
# rồi mở http://localhost:8080
```

## Ghi chú

- Video jumpscare được tải từ <https://www.cda.pl/video/875616684> (*Jeff The Killer Jumpscare (loud)*) và chỉ dùng cho mục đích giải trí.
- Video có âm thanh khá lớn — cân nhắc trước khi gửi cho người khác, nhất là người đang ở nơi yên tĩnh hoặc dễ giật mình.
- Trang được deploy bằng GitHub Pages: <https://hiyo41.github.io/christmas-gift/>
