# baseline3 vs v5  (5 runs, CPU 4x, Firebase RTT ~100ms)

| Metric | Before (median) | After (median) | Change | After p95 |
|---|---:|---:|---:|---:|
| Login page: first contentful paint | 584 ms | 524 ms | -10% | 548 |
| Login -> dashboard content in DOM | 1,551 ms | 918 ms | -41% | 1,273 |
| Login -> dashboard visually settled | 3,504 ms | 1,156 ms | -67% | 1,537 |
| Login -> skeleton flashes | 3 # | 1 # | -67% | 1 |
| Login -> Firestore requests | 22 # | 4 # | -82% | 4 |
| Login -> Firestore KB downloaded | 418 KB | 25.1 KB | -94% | 25.1 |
| Login -> total blocking time | 357 ms | 103 ms | -71% | 121 |
| Warm relaunch (authed) -> content in DOM | 2,098 ms | 1,294 ms | -38% | 1,343 |
| Warm relaunch -> visually settled | 4,048 ms | 1,552 ms | -62% | 1,627 |
| Warm relaunch -> LCP | 2,988 ms | 1,356 ms | -55% | 1,404 |
| Warm relaunch -> skeleton flashes | 2 # | 1 # | -50% | 1 |
| Warm relaunch -> Firestore KB | 419 KB | 0.4 KB | -100% | 0.8 |
| Warm relaunch -> total blocking time | 481 ms | 335 ms | -30% | 354 |
| Authed, empty cache -> content in DOM | 2,001 ms | 1,649 ms | -18% | 1,666 |
| Authed, empty cache -> settled | 4,067 ms | 1,896 ms | -53% | 1,905 |
| Authed, empty cache -> LCP | 2,940 ms | 1,696 ms | -42% | 1,712 |
| Authed, empty cache -> JS transferred | 220,160 B | 383,919 B | +74% | 383,919 |
| Tap fund -> fund page content | 770 ms | 414 ms | -46% | 437 |
| Tap fund -> fund page settled | 773 ms | 416 ms | -46% | 439 |
| Tap fund -> its 500 transactions loaded & shown | 1,297 ms | 2,225 ms | +71% | 2,377 |
| Tap fund -> Firestore KB | 678 KB | 678 KB | 0% | 678 |
| Tap fund -> Firestore requests | 3 # | 2 # | -33% | 2 |
| Tap fund -> total blocking time | 578 ms | 517 ms | -11% | 563 |
| Tap fund -> React commits | 13 # | 60 # | +362% | 66 |
| Fund page idle 8s -> CPU busy | 2,786 ms | 390 ms | -86% | 391 |
| Fund page idle 8s -> React commits | 2 # | 2 # | 0% | 3 |
| Fund page idle 8s -> layouts | 482 # | 2 # | -100% | 2 |
| Tap "Giao dịch" tab (500 tx) -> first row | 8,023 ms | 607 ms | -92% | 619 |
| Tap "Giao dịch" tab -> total blocking time | 7,901 ms | 429 ms | -95% | 445 |
| Tap "Giao dịch" tab -> worst input delay | 6,304 ms | 560 ms | -91% | 560 |
| Transactions tab DOM nodes | 41,866 # | 3,479 # | -92% | 3,479 |
| Transactions tab JS heap | 155 MB | 19.3 MB | -87% | 19.4 |
| Touch scroll: janky frames (>33ms) | 0.8 % | 0 % | -100% | 0 |
| Touch scroll: frame time p95 | 16.8 ms | 16.8 ms | 0% | 16.8 |
| Touch scroll: worst frame | 83.4 ms | 16.9 ms | -80% | 16.9 |
| Tap "Thêm giao dịch" -> sheet open | 1,840 ms | 279 ms | -85% | 284 |
| Open sheet -> worst input delay | 1,792 ms | 256 ms | -86% | 264 |
| Submit transaction -> row visible | 9,270 ms | 311 ms | -97% | 319 |
| Submit transaction -> sheet closed | 9,277 ms | 616 ms | -93% | 631 |
| Submit transaction -> total blocking time | 8,190 ms | 365 ms | -96% | 377 |
| Submit transaction -> Firestore KB | 749 KB | 0 KB | -100% | 0 |
| Submit transaction -> Firestore requests | 5 # | 1 # | -80% | 1 |
| Back to dashboard -> content | 512 ms | 84.4 ms | -84% | 108 |
| Back to dashboard -> settled | 2,140 ms | 306 ms | -86% | 355 |
| Relaunch -> open big fund: data shown | — ms | 1,510 ms | — | 1,543 |
| Relaunch -> open big fund: Firestore KB | — KB | 678 KB | — | 678 |
| Idle 30s -> Firestore KB downloaded | 1,384 KB | 0 KB | -100% | 0.1 |
| Idle 30s -> Firestore requests | 26 # | 0 # | -100% | 0 |
| Idle 30s -> CPU busy | 1,259 ms | 217 ms | -83% | 225 |
