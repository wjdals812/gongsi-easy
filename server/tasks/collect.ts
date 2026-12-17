// 10분마다 오늘(KST) 공시 수집. 자정 직후 1시간은 어제 것도 한 번 더 (늦게 올라온 공시)
// 수동 실행(dev): GET /_nitro/tasks/collect

export default defineTask({
  meta: { name: 'collect', description: 'DART 신규 공시 수집 → DB 저장' },
  async run() {
    const kst = new Date(Date.now() + 9 * 3600_000)
    const ymd = (d: Date) => d.toISOString().slice(0, 10).replaceAll('-', '')
    const dates = [ymd(kst)]
    if (kst.getUTCHours() === 0) dates.unshift(ymd(new Date(kst.getTime() - 86400_000)))

    const result: Record<string, number> = {}
    for (const date of dates) result[date] = await collect(date)
    return { result }
  },
})
