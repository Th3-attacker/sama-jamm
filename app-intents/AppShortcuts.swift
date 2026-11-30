import AppIntents

/// Les phrases que Siri comprend. Chaque phrase contient le nom de l'app. Les phrases sont compilées : en changer
/// demande un nouveau build. Français seulement pour l'instant (voir ECARTS.md pour l'arabe et l'anglais).
struct SamaJammShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: AjouterDepenseIntent(),
      phrases: [
        "Ajoute une dépense dans \(.applicationName)",
        "Ajouter une dépense dans \(.applicationName)",
      ],
      shortTitle: "Ajouter une dépense",
      systemImageName: "plus.circle"
    )
  }
}
