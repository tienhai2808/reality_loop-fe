"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Loader2, Pause, Play, Volume2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Playback = { audio: HTMLAudioElement; stop: () => void }
// Only the current public pronunciation clip is coordinated; no tokens or media cache.
let activePlayback: Playback | null = null

export function stopPronunciationPlayback() {
  activePlayback?.stop()
}

function activatePlayback(playback: Playback) {
  if (activePlayback !== playback) activePlayback?.stop()
  activePlayback = playback
}

function disposePlayback(playback: Playback) {
  if (activePlayback === playback) activePlayback = null
  const { audio } = playback
  audio.onplaying = null
  audio.onwaiting = null
  audio.onended = null
  audio.onerror = null
  audio.onpause = null
  audio.pause()
  audio.removeAttribute("src")
  audio.load()
}

export function PronunciationAudioButton({
  url,
  label,
  compact = false,
  scope = "",
  purpose = "pronunciation",
}: {
  url: string | null
  label: string
  compact?: boolean
  scope?: string
  purpose?: "pronunciation" | "listening"
}) {
  if (!url || !isPlayableAudioUrl(url)) return null
  return (
    <AudioPlaybackButton
      key={`${scope}:${url}`}
      url={url}
      label={label}
      compact={compact}
      purpose={purpose}
    />
  )
}

export function isPlayableAudioUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return parsed.protocol === "https:" && !parsed.username && !parsed.password
  } catch {
    return false
  }
}

function AudioPlaybackButton({
  url,
  label,
  compact,
  purpose,
}: {
  url: string
  label: string
  compact: boolean
  purpose: "pronunciation" | "listening"
}) {
  const [state, setState] = useState<
    "idle" | "loading" | "playing" | "paused" | "error"
  >("idle")
  const playbackRef = useRef<Playback | null>(null)
  const playAttempt = useRef(0)
  const errorId = useId()

  useEffect(
    () => () => {
      const playback = playbackRef.current
      playAttempt.current += 1
      playbackRef.current = null
      if (playback) disposePlayback(playback)
    },
    []
  )

  function stop() {
    playAttempt.current += 1
    const playback = playbackRef.current
    playbackRef.current = null
    if (playback) disposePlayback(playback)
    setState("idle")
  }

  function toggle() {
    const current = playbackRef.current
    if (current && state !== "paused") {
      playAttempt.current += 1
      current.audio.pause()
      setState("paused")
      return
    }
    if (current) {
      activatePlayback(current)
      resume(current)
      return
    }
    // Create and load media only in this user action, using the exact public URL.
    const audio = new Audio()
    const playback: Playback = { audio, stop }
    playbackRef.current = playback
    activatePlayback(playback)
    setState("loading")
    function fail() {
      if (playbackRef.current !== playback) return
      playbackRef.current = null
      disposePlayback(playback)
      setState("error")
    }
    audio.preload = "none"
    audio.crossOrigin = "anonymous"
    audio.onplaying = () => {
      if (playbackRef.current === playback && !audio.paused) setState("playing")
    }
    audio.onwaiting = () => {
      if (playbackRef.current === playback && !audio.paused) setState("loading")
    }
    audio.onpause = () => {
      if (playbackRef.current === playback && audio.paused && !audio.ended) {
        playAttempt.current += 1
        setState("paused")
      }
    }
    audio.onended = () => {
      if (playbackRef.current === playback) stop()
    }
    audio.onerror = fail
    try {
      audio.src = url
      resume(playback)
    } catch {
      fail()
    }
  }

  function resume(playback: Playback) {
    const attempt = ++playAttempt.current
    setState("loading")
    try {
      void playback.audio.play().catch(() => {
        if (playbackRef.current !== playback || playAttempt.current !== attempt)
          return
        playbackRef.current = null
        disposePlayback(playback)
        setState("error")
      })
    } catch {
      if (playbackRef.current !== playback) return
      playbackRef.current = null
      disposePlayback(playback)
      setState("error")
    }
  }

  const running = state === "loading" || state === "playing"
  const playLabel = purpose === "listening" ? "Phát âm thanh" : "Nghe phát âm"
  const title = `${running ? "Tạm dừng" : state === "paused" ? "Tiếp tục phát" : state === "error" ? "Thử phát lại" : playLabel}: ${label}`
  return (
    <div className={cn("min-w-0", compact ? "self-center" : "space-y-2")}>
      <Button
        type="button"
        variant="outline"
        size={compact ? "icon" : "default"}
        onClick={toggle}
        aria-label={title}
        title={compact ? title : undefined}
        aria-pressed={running}
        aria-describedby={state === "error" ? errorId : undefined}
        className={cn(
          compact ? "size-9" : "h-auto min-h-10 whitespace-normal py-2",
          running && "border-primary text-primary"
        )}
      >
        {state === "loading" ? (
          <Loader2
            className="size-4 motion-safe:animate-spin"
            aria-hidden="true"
          />
        ) : running ? (
          <Pause className="size-4" aria-hidden="true" />
        ) : state === "paused" ? (
          <Play className="size-4" aria-hidden="true" />
        ) : (
          <Volume2 className="size-4" aria-hidden="true" />
        )}
        {!compact ? (
          <span>
            {state === "loading"
              ? "Tạm dừng tải"
              : state === "playing"
                ? "Tạm dừng"
                : state === "paused"
                  ? "Tiếp tục phát"
                  : state === "error"
                    ? "Phát lại"
                    : playLabel}
          </span>
        ) : null}
      </Button>
      <span role="status" className="sr-only">
        {state === "loading"
          ? `Đang tải cách đọc ${label}. Nhấn lần nữa để tạm dừng.`
          : state === "playing"
            ? `Đang phát cách đọc ${label}.`
            : state === "paused"
              ? `Đã tạm dừng cách đọc ${label}.`
              : ""}
      </span>
      {state === "error" ? (
        <p
          id={errorId}
          role="alert"
          className="mt-1 break-words text-xs leading-5 text-destructive"
        >
          Không phát được âm thanh.
          {compact ? " Hãy thử lại." : " Kiểm tra kết nối rồi thử lại."}
        </p>
      ) : null}
    </div>
  )
}
