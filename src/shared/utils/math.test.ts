import { expect, test } from 'vitest'
import { mod } from './math.ts'

test('mod luôn trả về số không âm', () => {
  expect(mod(-30, 360)).toBe(330)
  expect(mod(370, 360)).toBe(10)
})
