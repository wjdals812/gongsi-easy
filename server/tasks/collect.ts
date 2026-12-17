// 10분마다 오늘(KST) 공시 수집. 자정 직후 1시간은 어제 것도 (늦게 올라온 공시)
// 두 날짜가 외부 호출 상한(CALL_BUDGET)을 나눠 쓴다. 남은 건 다음 실행에서 이어서
// 수동 실행(dev): GET /_nitro/tasks/collect

export default defineTask({
  meta: { name: 'collect', description: 'DART 신규 공시 수집 → DB 저장' },
  async run() {
    const today = todayKst()
    const dates = [today]
    if (new Date(Date.now() + 9 * 3600_000).getUTCHours() === 0) {
      const y = new Date(Date.now() + 9 * 3600_000 - 86400_000).toISOString().slice(0, 10).replaceAll('-', '')
      if (!(await isDone(y))) dates.unshift(y)
    }

    let budget = CALL_BUDGET
    const result: Record<string, { saved: number, left: number, calls: number }> = {}
    for (const date of dates) {
      if (budget < 5) break // 목록 조회도 못 할 만큼 남으면 다음 실행에
      result[date] = await collect(date, budget)
      budget -= result[date].calls
    }
    return { result }
  },
})
