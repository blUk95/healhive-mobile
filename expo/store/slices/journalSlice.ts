export interface JournalEntry {
  id: string
  title?: string
  content: string
  createdAt: string  // ISO datetime
  updatedAt: string  // ISO datetime
}

export const createJournalSlice = (set: any, get: any) => ({
  journalEntries: [] as JournalEntry[],

  addJournalEntry: (content: string, title?: string) => {
    const now = new Date().toISOString()
    const entry: JournalEntry = {
      id: Date.now().toString(),
      content,
      createdAt: now,
      updatedAt: now,
      ...(title ? { title } : {}),
    }
    set((state: any) => ({
      journalEntries: [entry, ...state.journalEntries],
    }))
  },

  updateJournalEntry: (id: string, content: string, ...rest: [] | [string | undefined]) => {
    const titleArgProvided = rest.length > 0
    const nextTitle = titleArgProvided ? rest[0] : undefined
    set((state: any) => ({
      journalEntries: state.journalEntries.map((e: JournalEntry) => {
        if (e.id !== id) return e
        let next: JournalEntry = {
          ...e,
          content,
          updatedAt: new Date().toISOString(),
        }
        if (titleArgProvided) {
          if (nextTitle) {
            next = { ...next, title: nextTitle }
          } else {
            const { title: _removed, ...withoutTitle } = next
            next = withoutTitle as JournalEntry
          }
        }
        return next
      }),
    }))
  },

  removeJournalEntry: (id: string) => {
    set((state: any) => ({
      journalEntries: state.journalEntries.filter((e: JournalEntry) => e.id !== id),
    }))
  },
})
