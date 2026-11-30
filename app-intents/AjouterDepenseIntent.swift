import AppIntents
internal import ExpoAppIntents

/// « Ajouter une dépense » : Siri, Raccourcis et Spotlight ouvrent l'app, qui ouvre la feuille de dépense.
/// Aucun montant ni aucune donnée du budget ne passe par ici : l'action ne porte que son nom. Le verrou du budget
/// s'applique dans l'app, à l'ouverture de la feuille.
struct AjouterDepenseIntent: AppIntent {
  static let title: LocalizedStringResource = "Ajouter une dépense"
  static let description = IntentDescription("Ouvre la feuille d'ajout d'une dépense dans le budget.")
  static let openAppWhenRun: Bool = true

  func perform() async throws -> some IntentResult {
    await AppIntentDispatcher.shared.dispatch(name: "ajouterDepense")
    return .result()
  }
}
