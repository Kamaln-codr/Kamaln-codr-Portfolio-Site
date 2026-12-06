# Fonts

These are the latin WOFF2 subsets used by `fonts.css`. They are self-hosted so the site makes no third-party font requests.

Source: Google Fonts, downloaded 2026-12-06.

| File | Family | Weight | SHA-256 |
| --- | --- | --- | --- |
| `pixelify-sans-latin.woff2` | Pixelify Sans | 400 to 700 | `4a5633a0c9c1b73abd133a56d3716c2d8df2ed03cb987346f72194aeb224f382` |
| `silkscreen-400-latin.woff2` | Silkscreen | 400 | `e6c72ea4702249202bcdd79d3343057e4e25ef1f04e3fcffd8602ab53b40b4cc` |
| `silkscreen-700-latin.woff2` | Silkscreen | 700 | `5741b7f01a127f40ed70281fa2f686e8fc2cfe241930a120e4d1a1cebe78f995` |
| `space-grotesk-latin.woff2` | Space Grotesk | 400 to 700 | `0640890476fc1198ab4de571fb658de443c4d85b66466ec09534a8737ab1ce9d` |
| `vt323-latin.woff2` | VT323 | 400 | `8ddbebcc1048154132e1d78eb9b1f7850bca1b7d857035ccf1cb4318ebc615b6` |

All families are licensed under the SIL Open Font License 1.1. The license texts are stored next to the font files as `OFL-PixelifySans.txt`, `OFL-Silkscreen.txt`, `OFL-SpaceGrotesk.txt`, and `OFL-VT323.txt`.

To verify a file on Windows:

```powershell
Get-FileHash .\fonts\space-grotesk-latin.woff2 -Algorithm SHA256
```
