// The application currently has one UI locale (root html lang="vi").
// Educational locales always come from LearningProfile and backend metadata.
export const readingUiLocale = "vi"
const number = (value: number) =>
  new Intl.NumberFormat(readingUiLocale).format(value)
export const readingMessages = {
  navigation: "Đọc hiểu",
  description:
    "Đọc đoạn văn, trả lời câu hỏi và xem giải thích theo nội dung bài.",
  openPassage: "Đọc bài",
  backToCatalog: "Các bài đọc",
  original: "Bài đọc gốc",
  translation: "Bản dịch",
  showTranslation: "Hiện bản dịch",
  hideTranslation: "Ẩn bản dịch",
  notes: "Ghi chú đọc",
  passageLink: "Xem đoạn văn",
  questionsLink: "Đến câu hỏi",
  questions: "Câu hỏi đọc hiểu",
  questionsUnavailable: "Hiện chưa có câu hỏi luyện tập.",
  loadingCatalog: "Đang tải các bài đọc…",
  loadingPassage: "Đang tải đoạn văn…",
  loadingQuestions: "Đang tải câu hỏi…",
  loadingMore: "Đang tải thêm…",
  loadMorePassages: "Xem thêm bài đọc",
  loadMoreQuestions: "Tải thêm câu hỏi",
  catalogEmpty: "Chưa có bài đọc được xuất bản.",
  unavailableLanguage: "Ngôn ngữ này hiện chưa có bài đọc.",
  unavailablePassage:
    "Bài đọc hoặc câu hỏi này hiện không có. Hãy mở lại từ danh mục.",
  noQuestions:
    "Hiện chưa có câu hỏi đọc hiểu cho bài này. Bạn vẫn có thể đọc đoạn văn và bản dịch nếu có.",
  fallback: (locale: string) => `Bản dịch dự phòng · ${locale}`,
  nativeFallback: "Hiển thị tiêu đề gốc",
  contentLocale: (locale: string) => `Ngôn ngữ nội dung · ${locale}`,
  questionCount: (count: number) => `${number(count)} câu hỏi`,
  position: (position: number, count: number) =>
    `Câu ${number(position)} / ${number(count)} câu đã tải`,
  selectedCount: (count: number, loaded: number) =>
    `Đã chọn ${number(count)} / ${number(loaded)} câu đã tải`,
  checkedCount: (count: number) => `${number(count)} câu đã kiểm tra`,
  questionState: (position: number, state: string) =>
    `Câu ${number(position)} · ${state}`,
  unselected: "Chưa chọn",
  selected: "Đã chọn",
  previous: "Câu trước",
  next: "Câu tiếp",
  check: "Kiểm tra đáp án đã chọn",
  checking: "Đang kiểm tra…",
  correct: "Đúng",
  incorrect: "Chưa đúng",
  yourAnswer: "Bạn đã chọn",
  correctAnswer: "Đáp án đúng",
  explanation: "Giải thích",
  resultTitle: "Kết quả nhóm vừa nộp",
  resultSummary: (
    count: number,
    correct: number,
    incorrect: number,
    accuracy: number
  ) =>
    `${number(count)} câu · ${number(correct)} đúng · ${number(incorrect)} chưa đúng · ${number(accuracy)}% chính xác`,
  partialResult:
    "Kết quả chỉ áp dụng cho nhóm câu đã nộp. Bạn có thể tiếp tục với các câu còn lại.",
  retryPractice: "Làm lại các câu đã tải",
  reload: "Tải lại nội dung",
  updated:
    "Nội dung đã thay đổi. Các lựa chọn cũ đã được xóa. Hãy đọc lại bản mới trước khi trả lời.",
  errors: {
    invalid:
      "Lựa chọn hoặc trang câu hỏi không còn hợp lệ. Hãy tải lại nội dung rồi thử lại.",
    network: "Chưa tải được nội dung. Hãy kiểm tra kết nối rồi thử lại.",
    unauthorized: "Phiên đã hết hạn. Hãy đăng nhập lại.",
    forbidden: "Hiện chưa thể mở bài đọc này. Hãy thử lại sau.",
    conflict:
      "Nội dung vừa thay đổi. Hãy tải lại bài đọc trước khi nộp đáp án.",
    oversized:
      "Nhóm đáp án quá lớn. Lần nộp tiếp theo sẽ dùng nhóm nhỏ hơn và giữ các lựa chọn còn lại.",
    singleOversized:
      "Không gửi được đáp án này trong giới hạn dung lượng. Hãy tải lại nội dung.",
    rateLimited: "Bạn đã thao tác quá nhanh. Hãy đợi rồi thử lại.",
    server: "Hiện chưa tải hoặc kiểm tra được bài đọc. Hãy thử lại sau.",
    choose: "Hãy chọn ít nhất một đáp án chưa kiểm tra.",
  },
}

export function readingLocaleName(locale: string): string {
  try {
    return (
      new Intl.DisplayNames([readingUiLocale], { type: "language" }).of(
        locale
      ) ?? locale
    )
  } catch {
    return locale
  }
}
