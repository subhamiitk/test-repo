import SwiftUI

struct GameOverView: View {
    let gameState: GameState
    let time: String
    let onPlayAgain: () -> Void

    var body: some View {
        VStack(spacing: 20) {
            Text(gameState == .won ? "You Won!" : "Game Over")
                .font(.largeTitle)
                .fontWeight(.bold)
                .foregroundColor(gameState == .won ? .green : .red)

            Text(gameState == .won ? "Congratulations!" : "Better luck next time!")
                .font(.title3)
                .foregroundColor(.secondary)

            if gameState == .won {
                HStack {
                    Image(systemName: "clock")
                    Text("Time: \(time)")
                }
                .font(.title2)
            }

            Button(action: onPlayAgain) {
                Text("Play Again")
                    .font(.headline)
                    .foregroundColor(.white)
                    .padding(.horizontal, 40)
                    .padding(.vertical, 15)
                    .background(Color.blue)
                    .cornerRadius(10)
            }
            .padding(.top, 10)
        }
        .padding(30)
        .background(
            RoundedRectangle(cornerRadius: 20)
                .fill(Color(.systemBackground))
                .shadow(radius: 10)
        )
    }
}

#Preview {
    ZStack {
        Color.gray.opacity(0.3)
        GameOverView(gameState: .won, time: "02:34", onPlayAgain: {})
    }
}
