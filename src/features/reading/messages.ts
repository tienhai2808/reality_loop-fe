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
  practice: {
    title: "Luyện đọc hiểu",
    start: "Bắt đầu luyện",
    starting: "Đang tạo bài luyện…",
    created: "Đang mở bài đã lưu…",
    resume: "Tiếp tục bài đang luyện",
    leave: "Về danh mục đọc",
    history: "Lịch sử luyện đọc",
    historyEmpty: "Chưa có bài luyện đọc được lưu.",
    loadingSession: "Đang tải bài luyện đã lưu…",
    loadingOptions: "Đang tải lựa chọn luyện đọc…",
    loadingHistory: "Đang tải lịch sử đọc…",
    loadHistory: "Xem thêm bài luyện",
    loadingProgress: "Đang tải tiến độ đọc…",
    restoring: "Đang kiểm tra yêu cầu tạo bài trước đó…",
    recoverStart: "Mở lại yêu cầu đã lưu",
    pendingStart:
      "Có yêu cầu tạo bài chưa xác nhận. Thử lại sẽ mở đúng bài đã tạo.",
    questionCount: "Số câu hỏi",
    loadOptions: "Tải thêm lựa chọn bài đọc",
    optionNotLoaded:
      "Bài này chưa có trong các lựa chọn đã tải. Hãy tải thêm lựa chọn để kiểm tra khả năng luyện.",
    unavailable:
      "Hiện chưa thể tạo bài luyện mới. Bạn vẫn có thể đọc nội dung hoặc mở bài đã lưu từ lịch sử.",
    sourceChanged:
      "Nội dung hoặc lựa chọn tạo bài đã thay đổi. Hãy tải lại nội dung trước khi bắt đầu lượt mới.",
    submit: "Kiểm tra câu trả lời",
    saving: "Đang lưu câu trả lời…",
    recovering: "Đang kiểm tra bản đã lưu…",
    recovered:
      "Bài đã được tải lại từ máy chủ. Hãy xem đáp án và trạng thái mới nhất trước khi tiếp tục.",
    answered: (answered: number, total: number) =>
      `Đã trả lời ${number(answered)} / ${number(total)} câu`,
    position: (position: number, total: number) =>
      `Câu ${number(position)} / ${number(total)}`,
    abandon: "Kết thúc bài luyện",
    abandonTitle: "Kết thúc bài luyện này?",
    abandonDescription:
      "Bài sẽ kết thúc và không thể tiếp tục. Các câu đã trả lời được giữ trong lịch sử. Bài kết thúc sớm sẽ không cộng vào tiến độ đọc hoàn thành.",
    cancelAbandon: "Luyện tiếp",
    completed: "Đã hoàn thành",
    abandoned: "Đã kết thúc sớm",
    inProgress: "Đang luyện",
    results: "Xem kết quả",
    reviewAnswers: "Xem lại câu trả lời",
    again: "Luyện bài mới",
    unanswered: "Chưa trả lời",
    nullAccuracy: "Chưa có độ chính xác",
    result: (
      total: number,
      answered: number,
      correct: number,
      incorrect: number,
      remaining: number
    ) =>
      `${number(total)} câu · ${number(answered)} đã trả lời · ${number(correct)} đúng · ${number(incorrect)} chưa đúng · ${number(remaining)} chưa trả lời`,
    accuracy: (value: number) => `${number(value)}% chính xác`,
    finishedAt: "Kết thúc",
    savedAt: "Lần lưu gần nhất",
    allStatuses: "Tất cả trạng thái",
    status: "Trạng thái",
    passage: "Bài đọc",
    allPassages: "Tất cả bài đọc",
    summary: "Tiến độ đọc hiểu",
    passages: (practiced: number, total: number) =>
      `Đã luyện ${number(practiced)} bài · ${number(total)} bài đang xuất bản`,
    progressMissing: "Thống kê chưa được tải",
    progressEmpty: "Chưa có bài luyện đọc hoàn thành.",
    loadProgress: "Xem thêm thống kê",
    unavailablePassage: "Bài đọc hiện không có để tạo lượt mới",
    originalProfile:
      "Bài luyện thuộc hồ sơ học gốc được ghi trong đường dẫn. Các thao tác tiếp tục dùng hồ sơ đó.",
    loadingResume: "Đang tìm bài luyện còn dở…",
    errors: {
      invalid:
        "Lựa chọn chưa hợp lệ hoặc số câu khả dụng đã thay đổi. Hãy tải lại lựa chọn rồi thử lại.",
      unavailable: "Không tìm thấy hồ sơ, bài luyện hoặc nội dung này.",
      changed:
        "Bài luyện hoặc nội dung đã thay đổi. Hãy xem bản mới nhất trước khi tiếp tục.",
      oversized: "Yêu cầu quá lớn. Hãy mở lại bài luyện rồi thử lại.",
    },
  },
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
