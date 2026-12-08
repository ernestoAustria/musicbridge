# MusicBridge

Privater Playlist-Manager als iPhone-freundliche Web-App (PWA).

## Ziele
- Playlists anzeigen, übertragen und zusammenführen
- Duplikate erkennen und Song-Matches prüfen
- Spotify und Apple Music zuerst; weitere Dienste nach API-Möglichkeiten
- Synchronisierung nur nach ausdrücklicher Aktivierung

## Technischer Ansatz
- React + TypeScript + Vite (Frontend)
- Sicherer Backend-Dienst für OAuth und Tokens
- Spotify Web API und Apple Music MusicKit/API, jeweils nach geltenden Zugangsbedingungen
- Keine Passwörter oder API-Secrets im Git-Repository oder Browser-Code

## Roadmap
1. PWA-Oberfläche und Playlist-Datenmodell
2. Spotify-Login und Playlists lesen
3. Apple-Music-Anbindung und kontrollierter Transfer mit Vorschau
4. Dubletten, Matching, weitere Anbieter und optionale Synchronisierung

**Status:** Projekt initialisiert. Es gibt noch keine funktionsfähige Musikdienst-Anbindung.
