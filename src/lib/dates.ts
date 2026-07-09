export function toDateOrNull(value: FormDataEntryValue | null) {
  return typeof value === "string" && value ? new Date(value) : null
}

export function toDateInputValue(value: Date | null) {
  return value ? value.toISOString().slice(0, 10) : ""
}
