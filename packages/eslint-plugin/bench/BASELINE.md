# Rule performance baseline (2026-12-12, 3 own rules)

Node v22.23.5, 3 timed run(s) per case after one warm-up, medians. Times are totals for the whole repository. Measured in a Linux cloud container. Only the plugin's own rules are timed; the wrapped jsx-a11y and angular-eslint rules cost what upstream costs. The generated React components, Angular templates and Angular components mix design-system components, native elements with allowed handlers, inline styles and component styles, so every rule has work on most lines. Re-run with `npm run bench` and compare.

| Case                             | Files |  Lines | Wall (ms) | Parse (ms) | Rules (ms) | Rules ms / file | Rules ms / 1k lines | Reports |
| -------------------------------- | ----: | -----: | --------: | ---------: | ---------: | --------------: | ------------------: | ------: |
| generated 100 files x 80 lines   |   100 |   8166 |       401 |        286 |       11.0 |           0.110 |               1.347 |       0 |
| generated 1000 files x 80 lines  |  1000 |  81666 |      3515 |       2433 |       98.4 |           0.098 |               1.205 |       0 |
| generated 5000 files x 80 lines  |  5000 | 408332 |     17322 |      11960 |      435.8 |           0.087 |               1.067 |       0 |
| generated 1000 files x 400 lines |  1000 | 403668 |     14954 |      11043 |      295.2 |           0.295 |               0.731 |       0 |

## Time per rule (ms)

| Case                             | no-focus-outline-removal | prefer-design-system-component | require-accessible-name |
| -------------------------------- | -----------------------: | -----------------------------: | ----------------------: |
| generated 100 files x 80 lines   |                     4.33 |                           3.22 |                    3.56 |
| generated 1000 files x 80 lines  |                    42.67 |                          24.55 |                   25.97 |
| generated 5000 files x 80 lines  |                   188.26 |                         115.43 |                  123.01 |
| generated 1000 files x 400 lines |                    78.95 |                         124.88 |                   92.18 |

[exited with code 0]
