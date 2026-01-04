import SwiftUI

struct GameHeaderView: View {
    @ObservedObject var viewModel: GameViewModel
    let onNewGame: () -> Void

    var body: some View {
        HStack(spacing: 20) {
            // Flags remaining
            HStack(spacing: 4) {
                Image(systemName: "flag.fill")
                    .foregroundColor(.red)
                Text("\(viewModel.remainingFlags)")
                    .font(.title2.monospacedDigit())
                    .fontWeight(.bold)
            }
            .frame(minWidth: 60)

            Spacer()

            // Game status / New game button
            Button(action: onNewGame) {
                ZStack {
                    Circle()
                        .fill(Color.yellow)
                        .frame(width: 44, height: 44)

                    Text(statusEmoji)
                        .font(.title)
                }
            }

            Spacer()

            // Timer
            HStack(spacing: 4) {
                Image(systemName: "clock")
                    .foregroundColor(.blue)
                Text(viewModel.formattedTime())
                    .font(.title2.monospacedDigit())
                    .fontWeight(.bold)
            }
            .frame(minWidth: 80)
        }
        .padding(.horizontal)
    }

    private var statusEmoji: String {
        switch viewModel.gameState {
        case .ready, .playing:
            return "😊"
        case .won:
            return "😎"
        case .lost:
            return "😵"
        }
    }
}

#Preview {
    GameHeaderView(viewModel: GameViewModel(), onNewGame: {})
        .padding()
}
