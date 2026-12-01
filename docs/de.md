# SEAT / CUPRA

Überwachen und steuern Sie Ihr SEAT oder CUPRA Elektroauto (Born, Tavascan) aus Gladys, über die Hersteller-Cloud (Internetverbindung erforderlich).

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store der externen Integrationen.
2. Suchen Sie **SEAT / CUPRA** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration**, wählen Sie die Marke (CUPRA oder SEAT) und geben Sie E-Mail und Passwort Ihres My-CUPRA-/My-SEAT-Kontos ein. Das Auto muss in der App bereits mit diesem Konto verknüpft sein. Mit **Verbindung testen** prüfen Sie die Angaben. Aktualisierungsintervall (standardmäßig 5 Minuten) und Schwelle für niedrige Batterie (standardmäßig 20 %) sind einstellbar.

## Verwendung

Starten Sie im Tab **Geräte** eine Suche: Jedes Fahrzeug des Kontos wird als Gerät gefunden, benannt nach dem Auto. Funktionen: Batteriestand, elektrische Reichweite, Ladekabel verbunden, Laden (Schalter), Klimatisierung (Schalter), Innentemperatur, Kilometerstand, verriegelt, Tür offen. Fügen Sie das Gerät wie jedes andere zu Dashboards und Szenen hinzu.

## Szenen und Dashboards

**Auslöser**: _Ladevorgang beendet_, _Batterie niedrig_, _Ladekabel angesteckt_, jeweils mit Fahrzeugfilter und dem Batteriestand als Szenenvariable. **Aktionen**: _Fahrzeug steuern_ (Laden oder Klimatisierung starten/stoppen) und _Fahrzeuge aktualisieren_. **Widget**: _Fahrzeugstatus_ zeigt Batterie, Reichweite, Ladekabel, Laden und Türen des gewählten Fahrzeugs, mit Tasten zum Starten/Stoppen des Ladens.

## Grenzen

Der Hersteller bietet keine offizielle API: Die Integration nutzt dieselbe Cloud wie die Apps, die sich ohne Vorankündigung ändern kann. Ver- und Entriegeln wird nicht angeboten. Ihr Passwort wird von Gladys gespeichert und nur an den Hersteller gesendet.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-seat-cupra/issues).
