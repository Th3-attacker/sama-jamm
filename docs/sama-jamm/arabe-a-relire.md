# Arabe écrit par l'assistant, à relire

Généré le 30 novembre 2026 depuis `src/i18n/ar.json`. Chaque ligne donne la clé, le français de référence et l'arabe actuel. « ✓ planche » : texte repris tel quel d'une planche arabe de la maquette, donc déjà validé en principe. Les formes `_zero`, `_one`, `_two`, `_few`, `_many`, `_other` sont les pluriels arabes (0, 1, 2, 3 à 10, 11 à 99, 100 et plus). Pour corriger : dites-moi la clé et le texte voulu.

## Carte « Prochaine prière » (Accueil)

| Clé | Français | Arabe |
| --- | --- | --- |
| `accueil.delaiLegende` | Dans | بعد |
| `accueil.heureLegende` | Heure de {{priere}} | وقت {{priere}} |
| `accueil.uniteHeure` | h | س |
| `accueil.uniteMinute` | min | د |

## Rapports

| Clé | Français | Arabe |
| --- | --- | --- |
| `rapports.titre` | Rapports | التقارير |
| `rapports.intro` | Vos six derniers cycles, sur ce téléphone. | آخر ست فترات، على هذا الهاتف. |
| `rapports.ligneBudget` | Dépenses par cycle et par enveloppe | المصروف حسب الفترة وحسب الظرف |
| `rapports.depenseCycle` | Dépensé ce cycle | المصروف في هذه الفترة |
| `rapports.hausse` | {{pourcent}} % de plus que le cycle précédent | أكثر بنسبة {{pourcent}}٪ من الفترة السابقة |
| `rapports.baisse` | {{pourcent}} % de moins que le cycle précédent | أقل بنسبة {{pourcent}}٪ من الفترة السابقة |
| `rapports.stable` | Même niveau que le cycle précédent | المستوى نفسه كالفترة السابقة |
| `rapports.montantPrecedent` | ({{montant}}) | ({{montant}}) |
| `rapports.parCycle` | Dépenses par cycle | المصروف حسب الفترة |
| `rapports.moyenne` | Moyenne {{montant}} | المتوسط {{montant}} |
| `rapports.ceCycle` | Ce cycle | هذه الفترة |
| `rapports.graphique` | Dépenses des derniers cycles : {{liste}}. Moyenne {{moyenne}}. | المصروف في آخر الفترات: {{liste}}. المتوسط {{moyenne}}. |
| `rapports.parEnveloppe` | Par enveloppe, ce cycle et le précédent | حسب الظرف، هذه الفترة والسابقة |
| `rapports.enveloppePlus` | ▲ {{montant}} de plus ({{avant}} avant) | ▲ أكثر بـ {{montant}} (كان {{avant}}) |
| `rapports.enveloppeMoins` | ▼ {{montant}} de moins ({{avant}} avant) | ▼ أقل بـ {{montant}} (كان {{avant}}) |
| `rapports.enveloppeEgal` | = Même niveau ({{avant}} avant) | = المستوى نفسه (كان {{avant}}) |
| `rapports.enveloppeNouvelle` | ▲ Rien au cycle précédent | ▲ لا شيء في الفترة السابقة |
| `rapports.videTitre` | Pas encore de rapport | لا تقرير بعد |
| `rapports.videTexte` | Les rapports apparaissent après votre premier cycle terminé. Ajoutez vos dépenses : on compare à la fin du mois. | تظهر التقارير بعد انتهاء فترتك الأولى. أضف مصروفاتك: تتم المقارنة في نهاية الشهر. |

## Alertes de plafond

| Clé | Français | Arabe |
| --- | --- | --- |
| `alertes.ligneBudget` | Prévenir quand une enveloppe approche de son plafond | التنبيه عند اقتراب ظرف من سقفه |
| `alertes.titreSeuil` | {{nom}} : {{pourcent}} % utilisés | {{nom}}: استُخدم {{pourcent}}٪ |
| `alertes.texteSeuil_zero` | Il reste {{reste}} pour {{count}} jours dans cette enveloppe. | تبقى {{reste}} في هذا الظرف. |
| `alertes.texteSeuil_one` | Il reste {{reste}} pour {{count}} jour dans cette enveloppe. | تبقى {{reste}} ليوم واحد في هذا الظرف. |
| `alertes.texteSeuil_two` | Il reste {{reste}} pour {{count}} jours dans cette enveloppe. | تبقى {{reste}} ليومين في هذا الظرف. |
| `alertes.texteSeuil_few` | Il reste {{reste}} pour {{count}} jours dans cette enveloppe. | تبقى {{reste}} لـ {{count}} أيام في هذا الظرف. |
| `alertes.texteSeuil_many` | Il reste {{reste}} pour {{count}} jours dans cette enveloppe. | تبقى {{reste}} لـ {{count}} يومًا في هذا الظرف. |
| `alertes.texteSeuil_other` | Il reste {{reste}} pour {{count}} jours dans cette enveloppe. | تبقى {{reste}} لـ {{count}} يوم في هذا الظرف. |
| `alertes.titreDepasse` | {{nom}} : plafond dépassé | {{nom}}: تجاوز السقف |
| `alertes.texteDepasse` | {{ecart}} au-delà du plafond. Vous pouvez ajuster le plafond ou continuer. | {{ecart}} فوق السقف. يمكنك تعديل السقف أو المتابعة. |
| `alertes.ajuster` | Ajuster le plafond | تعديل السقف |

## À venir

| Clé | Français | Arabe |
| --- | --- | --- |
| `avenir.titre` ✓ planche | À venir | القادم |
| `avenir.intro` ✓ planche | Loyer, factures, abonnements : ce qui tombe bientôt. | الإيجار والفواتير والاشتراكات: ما يحل قريبًا. |
| `avenir.carteVide` | Loyer, factures, abonnements. | الإيجار والفواتير والاشتراكات. |
| `avenir.carteProches_zero` | {{count}} échéances d'ici une semaine | لا مستحقات خلال أسبوع |
| `avenir.carteProches_one` | {{count}} échéance d'ici une semaine | مستحق واحد خلال أسبوع |
| `avenir.carteProches_two` | {{count}} échéances d'ici une semaine | مستحقان خلال أسبوع |
| `avenir.carteProches_few` | {{count}} échéances d'ici une semaine | {{count}} مستحقات خلال أسبوع |
| `avenir.carteProches_many` | {{count}} échéances d'ici une semaine | {{count}} مستحقًا خلال أسبوع |
| `avenir.carteProches_other` | {{count}} échéances d'ici une semaine | {{count}} مستحق خلال أسبوع |
| `avenir.enRetard` ✓ planche | En retard | متأخر |
| `avenir.semaine` ✓ planche | Cette semaine | هذا الأسبوع |
| `avenir.plusTard` ✓ planche | Plus tard | لاحقًا |
| `avenir.retard_zero` | En retard de {{count}} jours | متأخر |
| `avenir.retard_one` | En retard de {{count}} jour | متأخر بيوم واحد |
| `avenir.retard_two` | En retard de {{count}} jours | متأخر بيومين |
| `avenir.retard_few` | En retard de {{count}} jours | متأخر بـ {{count}} أيام |
| `avenir.retard_many` | En retard de {{count}} jours | متأخر بـ {{count}} يومًا |
| `avenir.retard_other` | En retard de {{count}} jours | متأخر بـ {{count}} يوم |
| `avenir.aujourdhui` | Aujourd'hui | اليوم |
| `avenir.dans_zero` | Dans {{count}} jours | اليوم |
| `avenir.dans_one` | Dans {{count}} jour | بعد يوم واحد |
| `avenir.dans_two` | Dans {{count}} jours | بعد يومين |
| `avenir.dans_few` | Dans {{count}} jours | بعد {{count}} أيام |
| `avenir.dans_many` | Dans {{count}} jours | بعد {{count}} يومًا |
| `avenir.dans_other` | Dans {{count}} jours | بعد {{count}} يوم |
| `avenir.marquerPayee` ✓ planche | Marquer payée | تحديد كمدفوع |
| `avenir.marquerPayeeNom` | Marquer {{nom}} payée | تحديد {{nom}} كمدفوع |
| `avenir.nouvelle` ✓ planche | Nouvelle échéance | مستحق جديد |
| `avenir.aucunRappel` ✓ planche | Aucun rappel : vos échéances s'affichent ici et sur l'écran Budget. | لا تذكيرات: تظهر مستحقاتك هنا وفي شاشة الميزانية. |
| `avenir.videTitre` | Aucune échéance | لا مستحقات |
| `avenir.videTexte` | Ajoutez votre loyer, vos factures ou vos abonnements pour les voir arriver. Aucun rappel : ils s’affichent ici et sur l’écran Budget. | أضف الإيجار أو الفواتير أو الاشتراكات لتراها قبل موعدها. لا تذكيرات: تظهر هنا وفي شاشة الميزانية. |
| `avenir.modifier` | Modifier l'échéance | تعديل المستحق |
| `avenir.introForm` ✓ planche | Une dépense qui revient : vous la payez, vous la marquez. | مصروف يتكرر: تدفعه ثم تحدده كمدفوع. |
| `avenir.nom` ✓ planche | Nom | الاسم |
| `avenir.nomPlaceholder` | Loyer, électricité, internet… | الإيجار، الكهرباء، الإنترنت… |
| `avenir.montant` ✓ planche | Montant | المبلغ |
| `avenir.date` ✓ planche | Prochaine date | التاريخ القادم |
| `avenir.datePlaceholder` ✓ planche | jj/mm/aaaa | يوم/شهر/سنة |
| `avenir.dateInvalide` | Cette date n'existe pas. | هذا التاريخ غير موجود. |
| `avenir.repeter` ✓ planche | Répéter | التكرار |
| `avenir.repetition.jamais` ✓ planche | Jamais | أبدًا |
| `avenir.repetition.semaine` ✓ planche | Chaque semaine | كل أسبوع |
| `avenir.repetition.mois` ✓ planche | Chaque mois | كل شهر |
| `avenir.repetitionCourte.semaine` | chaque semaine | كل أسبوع |
| `avenir.repetitionCourte.mois` ✓ planche | chaque mois | كل شهر |
| `avenir.enveloppe` ✓ planche | Enveloppe | الظرف |
| `avenir.compte` ✓ planche | Compte | الحساب |
| `avenir.aucune` | Aucune | بدون |
| `avenir.aucun` | Aucun | بدون |
| `avenir.choisirEnveloppe` | Choisir l'enveloppe | اختر الظرف |
| `avenir.choisirCompte` | Choisir le compte | اختر الحساب |
| `avenir.enveloppeAPayer` | Dans quelle enveloppe compter « {{nom}} » ? | في أي ظرف نحسب «{{nom}}»؟ |
| `avenir.supprimer` | Supprimer l'échéance | حذف المستحق |
| `avenir.supprimerTitre` | Supprimer cette échéance ? | حذف هذا المستحق؟ |
| `avenir.supprimerTexte` | « {{nom}} » ne reviendra plus dans cette liste. Les dépenses déjà payées restent dans l'historique. | لن يعود «{{nom}}» إلى هذه القائمة. تبقى المصروفات المدفوعة في السجل. |
| `avenir.enregistree` | Échéance enregistrée | تم حفظ المستحق |
| `avenir.supprimee` | Échéance supprimée | تم حذف المستحق |
| `avenir.introuvable` | Cette échéance n'existe plus. | هذا المستحق لم يعد موجودًا. |
| `avenir.payeeSousTitre` | {{nom}} marquée payée. | تم تحديد {{nom}} كمدفوع. |
| `avenir.payeeTitre` | {{nom}} · payée | {{nom}} · مدفوع |
| `avenir.payeeTexte` | {{montant}} sont comptés dans l'enveloppe {{enveloppe}}, depuis votre téléphone. La prochaine échéance est le {{date}}. | تم احتساب {{montant}} في ظرف {{enveloppe}}، من هاتفك. المستحق القادم في {{date}}. |
| `avenir.payeeTexteSans` | {{montant}} sont comptés dans l'enveloppe {{enveloppe}}, depuis votre téléphone. Cette échéance ne se répète pas : elle quitte la liste. | تم احتساب {{montant}} في ظرف {{enveloppe}}، من هاتفك. هذا المستحق لا يتكرر: يغادر القائمة. |
| `avenir.changements` | Ce qui a changé | ما تغيّر |
| `avenir.prochaine` | Prochaine échéance | المستحق القادم |
| `avenir.annulerPaiement` | Annuler le paiement | إلغاء الدفع |
| `avenir.annulerAide` | Vous pouvez annuler tant que vous restez sur cet écran. | يمكنك الإلغاء ما دمت في هذه الشاشة. |
| `avenir.paiementAnnule` | Paiement annulé | تم إلغاء الدفع |
| `avenir.retour` | Retour à À venir | العودة إلى القادم |

## Raccourcis d’icône et widget

| Clé | Français | Arabe |
| --- | --- | --- |
| `raccourcis.depense` | Ajouter une dépense | إضافة مصروف |
| `raccourcis.priere` | Prochaine prière | الصلاة القادمة |
| `raccourcis.lecture` | Reprendre ma lecture | متابعة القراءة |
| `raccourcis.ecouter` | Écouter une sourate | الاستماع إلى سورة |
| `raccourcis.widgetDepense` | Ajouter une dépense | إضافة مصروف |
| `raccourcis.widgetBudget` | Budget | الميزانية |

## Sauvegarde : copies automatiques

| Clé | Français | Arabe |
| --- | --- | --- |
| `sauvegarde.copies.titre` | Copie automatique | النسخ التلقائي |
| `sauvegarde.copies.aide` | Une par semaine, à l'ouverture du budget | نسخة كل أسبوع، عند فتح الميزانية |
| `sauvegarde.copies.derniere` | Dernière copie automatique | آخر نسخة تلقائية |
| `sauvegarde.copies.chiffree` | Chiffrée, sur ce téléphone. | مشفّرة، على هذا الهاتف. |
| `sauvegarde.copies.gardees` | Copies gardées ({{count}}) | النسخ المحفوظة ({{count}}) |
| `sauvegarde.copies.aucune` | Aucune copie pour l'instant. La première se fait à la prochaine ouverture du budget. | لا توجد نسخ بعد. تُنشأ الأولى عند فتح الميزانية في المرة القادمة. |
| `sauvegarde.copies.restaurer` | Restaurer | استعادة |
| `sauvegarde.copies.restaurerNom` | Restaurer la copie du {{date}} | استعادة نسخة {{date}} |
| `sauvegarde.copies.avant` | Avant la restauration | قبل الاستعادة |
| `sauvegarde.copies.cycleEnCours` | Cycle en cours | الفترة الحالية |
| `sauvegarde.copies.cyclePrecedent` | Cycle précédent | الفترة السابقة |
| `sauvegarde.copies.ko` | {{valeur}} Ko | {{valeur}} ك.ب |
| `sauvegarde.copies.mo` | {{valeur}} Mo | {{valeur}} م.ب |
| `sauvegarde.copies.bandeau` | Ces copies protègent d'une erreur, pas d'un téléphone perdu. Exportez un fichier et gardez-le ailleurs. | تحميك هذه النسخ من الخطأ، لا من ضياع الهاتف. صدّر ملفًا واحتفظ به في مكان آخر. |
| `sauvegarde.copies.echecTitre` | La copie de cette semaine n'a pas pu se faire | تعذّر إنشاء نسخة هذا الأسبوع |
| `sauvegarde.copies.echecEspace` | Il n'y a pas assez de place sur le téléphone. Vos données du budget n'ont pas bougé. Libérez de la place, puis réessayez. | لا توجد مساحة كافية على الهاتف. بيانات ميزانيتك لم تتغيّر. حرّر بعض المساحة ثم أعد المحاولة. |
| `sauvegarde.copies.echecAutre` | La copie n'a pas pu être écrite. Vos données du budget n'ont pas bougé. Réessayez dans un moment. | تعذّرت كتابة النسخة. بيانات ميزانيتك لم تتغيّر. أعد المحاولة بعد قليل. |
| `sauvegarde.copies.reessayer` | Réessayer maintenant | أعد المحاولة الآن |
| `sauvegarde.copies.aujourdhui` | Aujourd'hui · {{heure}} | اليوم · {{heure}} |
| `sauvegarde.copies.jourHeure` | {{jour}} · {{heure}} | {{jour}} · {{heure}} |
| `sauvegarde.copie.titre` | Restaurer | استعادة |
| `sauvegarde.copie.sousTitre` | Copie du {{date}} | نسخة {{date}} |
| `sauvegarde.copie.avertTitre` | Remplacer le budget actuel ? | استبدال الميزانية الحالية؟ |
| `sauvegarde.copie.avert` | Le budget revient à l'état de cette copie. Ce que vous avez saisi depuis ce jour-là sera perdu. Une copie du budget actuel est faite juste avant, pour pouvoir revenir en arrière. | ترجع الميزانية إلى حالة هذه النسخة، وما سجّلته بعد ذلك اليوم سيضيع. تُنشأ نسخة من الميزانية الحالية قبل ذلك مباشرة لتتمكن من الرجوع. |
| `sauvegarde.copie.contient` | Cette copie contient | تحتوي هذه النسخة على |
| `sauvegarde.copie.enveloppes_zero` | {{count}} enveloppes | لا أظرفة |
| `sauvegarde.copie.enveloppes_one` | {{count}} enveloppe | ظرف واحد |
| `sauvegarde.copie.enveloppes_two` | {{count}} enveloppes | ظرفان |
| `sauvegarde.copie.enveloppes_few` | {{count}} enveloppes | {{count}} أظرفة |
| `sauvegarde.copie.enveloppes_many` | {{count}} enveloppes | {{count}} ظرفًا |
| `sauvegarde.copie.enveloppes_other` | {{count}} enveloppes | {{count}} ظرف |
| `sauvegarde.copie.operations_zero` | {{count}} opérations | لا عمليات |
| `sauvegarde.copie.operations_one` | {{count}} opération | عملية واحدة |
| `sauvegarde.copie.operations_two` | {{count}} opérations | عمليتان |
| `sauvegarde.copie.operations_few` | {{count}} opérations | {{count}} عمليات |
| `sauvegarde.copie.operations_many` | {{count}} opérations | {{count}} عملية |
| `sauvegarde.copie.operations_other` | {{count}} opérations | {{count}} عملية |
| `sauvegarde.copie.chiffreeTaille` | Chiffrée · {{taille}} | مشفّرة · {{taille}} |
| `sauvegarde.copie.bouton` | Restaurer cette copie | استعادة هذه النسخة |
| `sauvegarde.copie.illisible` | Cette copie ne peut pas être lue. Votre budget n'a pas bougé. | تعذّرت قراءة هذه النسخة. ميزانيتك لم تتغيّر. |
| `sauvegarde.copie.introuvable` | Cette copie n'existe plus. | هذه النسخة لم تعد موجودة. |

## Dédicace d'un nom (2 décembre 2026)

| Clé | Français | Arabe |
| --- | --- | --- |
| `dedicace.texte` | Dédiez le nom d’un proche : comme une aumône continue, si Dieu le veut. | أهدِ اسم فقيدك، ستكون كصدقة جارية إن شاء الله. |
| `dedicace.problemes.trop-court` | Écrivez le nom du proche : au moins 2 lettres. | اكتب اسم الفقيد أو الفقيدة: حرفان على الأقل. |
| `dedicace.problemes.trop-long` | Ce nom est trop long : 80 caractères au maximum. | هذا الاسم طويل جدًا: 80 حرفًا على الأكثر. |
| `dedicace.problemes.caracteres` | Écrivez seulement des lettres : pas de chiffres ni de symboles comme @ / # *. | اكتب حروفًا فقط: دون أرقام أو رموز مثل @ / # *. |
| `dedicace.problemes.lien` | Un lien ne peut pas être publié. Écrivez seulement le nom. | لا يمكن نشر رابط. اكتب الاسم فقط. |
