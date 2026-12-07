export type Point = { x: number; y: number }
export type Corners = [Point, Point, Point, Point]

function solve(matrix: number[][], values: number[]): number[] {
  const rows = matrix.map((row, index) => [...row, values[index]])
  for (let column = 0; column < values.length; column++) {
    let pivot = column
    for (let row = column + 1; row < values.length; row++) {
      if (Math.abs(rows[row][column]) > Math.abs(rows[pivot][column])) pivot = row
    }
    if (Math.abs(rows[pivot][column]) < 1e-10)
      throw new Error('Sudut acuan tidak membentuk bidang yang valid')
    ;[rows[column], rows[pivot]] = [rows[pivot], rows[column]]
    const divisor = rows[column][column]
    for (let index = column; index <= values.length; index++) rows[column][index] /= divisor
    for (let row = 0; row < values.length; row++) {
      if (row === column) continue
      const factor = rows[row][column]
      for (let index = column; index <= values.length; index++) {
        rows[row][index] -= factor * rows[column][index]
      }
    }
  }
  return rows.map((row) => row[values.length])
}

export function measureOnPlane(
  corners: Corners,
  start: Point,
  end: Point,
  widthMm: number,
  heightMm: number
): number {
  if (widthMm <= 0 || heightMm <= 0) throw new Error('Ukuran kartu harus lebih besar dari nol')
  const area =
    corners.reduce((sum, point, index) => {
      const next = corners[(index + 1) % 4]
      return sum + point.x * next.y - next.x * point.y
    }, 0) / 2
  if (Math.abs(area) < 0.0001) throw new Error('Empat sudut kartu terlalu rapat')
  const cross = corners.map((point, index) => {
    const next = corners[(index + 1) % 4]
    const following = corners[(index + 2) % 4]
    return (next.x - point.x) * (following.y - next.y) - (next.y - point.y) * (following.x - next.x)
  })
  if (cross.some((value) => Math.abs(value) < 1e-8 || Math.sign(value) !== Math.sign(cross[0]))) {
    throw new Error('Urutan empat sudut kartu harus searah dan tidak berpotongan')
  }
  const destinations: Corners = [
    { x: 0, y: 0 },
    { x: widthMm, y: 0 },
    { x: widthMm, y: heightMm },
    { x: 0, y: heightMm },
  ]
  const matrix: number[][] = []
  const values: number[] = []
  corners.forEach((source, index) => {
    const target = destinations[index]
    matrix.push([source.x, source.y, 1, 0, 0, 0, -target.x * source.x, -target.x * source.y])
    values.push(target.x)
    matrix.push([0, 0, 0, source.x, source.y, 1, -target.y * source.x, -target.y * source.y])
    values.push(target.y)
  })
  const h = solve(matrix, values)
  const project = (point: Point) => {
    const denominator = h[6] * point.x + h[7] * point.y + 1
    if (Math.abs(denominator) < 1e-8) throw new Error('Titik ukur terlalu jauh dari bidang kartu')
    return {
      x: (h[0] * point.x + h[1] * point.y + h[2]) / denominator,
      y: (h[3] * point.x + h[4] * point.y + h[5]) / denominator,
    }
  }
  const a = project(start)
  const b = project(end)
  const distance = Math.hypot(b.x - a.x, b.y - a.y)
  if (!Number.isFinite(distance) || distance <= 0)
    throw new Error('Pilih dua titik ukur yang berbeda')
  return distance
}
