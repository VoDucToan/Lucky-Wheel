/**
 * querySelector có type và báo lỗi ngay khi không tìm thấy element,
 * thay vì trả về null rồi gây lỗi ở chỗ khác khó tìm.
 */
export function qs<T extends Element = HTMLElement>(
  selector: string,
  parent: ParentNode = document,
): T {
  const el = parent.querySelector<T>(selector)
  if (!el) {
    throw new Error(`Element not found: ${selector}`)
  }
  return el
}
