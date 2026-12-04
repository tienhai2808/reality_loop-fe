import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import credits from "@/features/language-foundations/data/audio-credits.json"
import { languageLabel } from "@/features/learning-profile/lib/language-options"

export const metadata = { title: "Nguồn âm thanh" }

export default function AudioCreditsPage() {
  return (
    <div className="max-w-3xl space-y-8">
      <Link
        href="/learn"
        className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Về Học
      </Link>
      <header className="space-y-3">
        <h1 className="text-2xl font-semibold tracking-tight">
          Nguồn âm thanh
        </h1>
        <p className="text-sm leading-7 text-muted-foreground">
          Âm thanh học gồm các bản ghi từ Wikimedia Commons và giọng nói được
          tổng hợp sẵn. Thông tin tác giả, nguồn và giấy phép dưới đây được
          trích từ các bản kê âm thanh của Reality Loop.
        </p>
      </header>
      {credits.map((bundle) => (
        <section
          key={bundle.bundle}
          className="space-y-5"
          aria-labelledby={`audio-${bundle.languageCode}`}
        >
          <h2
            id={`audio-${bundle.languageCode}`}
            className="text-lg font-semibold"
          >
            {languageLabel(bundle.languageCode)}
          </h2>
          {bundle.synthetic.map((source) => (
            <div
              key={`${source.sourcePage}:${source.engine}`}
              className="space-y-2 border-y border-border py-4 text-sm leading-7"
            >
              <h3 className="font-medium">Giọng nói tổng hợp sẵn</h3>
              <p lang="en" className="break-words">
                {source.author}
              </p>
              <p lang="en" className="break-words text-muted-foreground">
                {source.engine}
              </p>
              <p lang="en" className="break-words text-muted-foreground">
                {source.modifications}
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                <SourceLink href={source.sourcePage}>
                  Nguồn phần mềm / giọng nói
                </SourceLink>
                <SourceLink href={source.licenseUrl}>
                  {source.license}
                </SourceLink>
              </div>
            </div>
          ))}
          <details className="rounded-md border border-border px-4">
            <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring">
              Bản ghi từ Wikimedia Commons
            </summary>
            <ul className="divide-y divide-border">
              {bundle.recordings.map((source) => (
                <li
                  key={source.sourcePage}
                  className="space-y-2 py-4 text-sm leading-6"
                >
                  <h3
                    lang={bundle.languageCode}
                    className="break-words font-medium"
                  >
                    {source.sourceDescription}
                  </h3>
                  <p className="break-words">{source.author}</p>
                  <p
                    lang="en"
                    className="break-words text-xs text-muted-foreground"
                  >
                    {source.modifications}
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-2">
                    <SourceLink href={source.sourcePage}>
                      Trang bản ghi gốc
                    </SourceLink>
                    <SourceLink href={source.licenseUrl}>
                      {source.license}
                    </SourceLink>
                  </div>
                </li>
              ))}
            </ul>
          </details>
        </section>
      ))}
      <p className="text-xs leading-6 text-muted-foreground">
        Tổng hợp tiếng Nhật sử dụng Open JTalk, từ điển NAIST và giọng NIT
        ATR503 M001. Các tệp tổng hợp tiếng Đức do Reality Loop tạo bằng eSpeak
        NG được cung cấp theo CC0; giấy phép phần mềm eSpeak NG được ghi riêng
        trong thông tin nguồn.
      </p>
    </div>
  )
}

function SourceLink({
  href,
  children,
}: {
  href: string
  children: React.ReactNode
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="break-words rounded-sm underline underline-offset-4 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </a>
  )
}
