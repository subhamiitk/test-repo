import Foundation

struct Board {
    let rows: Int
    let columns: Int
    let mineCount: Int
    var cells: [[Cell]]

    init(rows: Int, columns: Int, mineCount: Int) {
        self.rows = rows
        self.columns = columns
        self.mineCount = mineCount
        self.cells = []

        // Initialize empty grid
        for row in 0..<rows {
            var rowCells: [Cell] = []
            for column in 0..<columns {
                rowCells.append(Cell(row: row, column: column))
            }
            cells.append(rowCells)
        }
    }

    mutating func placeMines(excludingRow: Int, excludingColumn: Int) {
        var minesPlaced = 0
        var availablePositions: [(Int, Int)] = []

        // Collect all valid positions (excluding the first clicked cell and its neighbors)
        for row in 0..<rows {
            for column in 0..<columns {
                let isExcluded = abs(row - excludingRow) <= 1 && abs(column - excludingColumn) <= 1
                if !isExcluded {
                    availablePositions.append((row, column))
                }
            }
        }

        availablePositions.shuffle()

        // Place mines
        while minesPlaced < mineCount && !availablePositions.isEmpty {
            let position = availablePositions.removeFirst()
            cells[position.0][position.1].isMine = true
            minesPlaced += 1
        }

        // Calculate adjacent mine counts
        calculateAdjacentMines()
    }

    mutating func calculateAdjacentMines() {
        for row in 0..<rows {
            for column in 0..<columns {
                if !cells[row][column].isMine {
                    cells[row][column].adjacentMines = countAdjacentMines(row: row, column: column)
                }
            }
        }
    }

    func countAdjacentMines(row: Int, column: Int) -> Int {
        var count = 0
        for neighborRow in (row - 1)...(row + 1) {
            for neighborColumn in (column - 1)...(column + 1) {
                if neighborRow >= 0 && neighborRow < rows &&
                   neighborColumn >= 0 && neighborColumn < columns &&
                   cells[neighborRow][neighborColumn].isMine {
                    count += 1
                }
            }
        }
        return count
    }

    func getNeighbors(row: Int, column: Int) -> [(Int, Int)] {
        var neighbors: [(Int, Int)] = []
        for neighborRow in (row - 1)...(row + 1) {
            for neighborColumn in (column - 1)...(column + 1) {
                if neighborRow >= 0 && neighborRow < rows &&
                   neighborColumn >= 0 && neighborColumn < columns &&
                   !(neighborRow == row && neighborColumn == column) {
                    neighbors.append((neighborRow, neighborColumn))
                }
            }
        }
        return neighbors
    }

    var revealedCount: Int {
        cells.flatMap { $0 }.filter { $0.isRevealed }.count
    }

    var flaggedCount: Int {
        cells.flatMap { $0 }.filter { $0.isFlagged }.count
    }

    var nonMineCount: Int {
        rows * columns - mineCount
    }
}
