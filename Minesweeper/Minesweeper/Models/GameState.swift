import Foundation

enum GameState: Equatable {
    case ready
    case playing
    case won
    case lost
}

enum Difficulty: String, CaseIterable, Identifiable {
    case easy = "Easy"
    case medium = "Medium"
    case hard = "Hard"

    var id: String { rawValue }

    var rows: Int {
        switch self {
        case .easy: return 8
        case .medium: return 12
        case .hard: return 16
        }
    }

    var columns: Int {
        switch self {
        case .easy: return 8
        case .medium: return 10
        case .hard: return 12
        }
    }

    var mineCount: Int {
        switch self {
        case .easy: return 10
        case .medium: return 25
        case .hard: return 45
        }
    }
}
