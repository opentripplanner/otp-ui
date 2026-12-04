# @opentripplanner/location-field

## 4.2.3

### Patch Changes

- [#962](https://github.com/opentripplanner/otp-ui/pull/962) [`af76097`](https://github.com/opentripplanner/otp-ui/commit/af760976d238a9289e08a5bc723f5f430f3de444) Thanks [@daniel-heppner-ibigroup](https://github.com/daniel-heppner-ibigroup)! - Enable TS strict mode in transit-vehicle-overlay package.

* [#984](https://github.com/opentripplanner/otp-ui/pull/984) [`84b8a47`](https://github.com/opentripplanner/otp-ui/commit/84b8a47aa427b58e8f7eb4ca266ff14bc26988b2) Thanks [@nikkisato](https://github.com/nikkisato)! - Fix location field ARIA when there are no selectable options: stop counting disabled current-location in the selectable lookup, set `aria-expanded="false"` when nothing is selectable, set `aria-disabled` only when the menu is completely empty, and include unavailable status in the toggle and combobox accessible names for screen readers.

* Updated dependencies [[`c61f1a7`](https://github.com/opentripplanner/otp-ui/commit/c61f1a7729c0ceac57d36ae5acf7658b08c2f58b), [`b81a7e8`](https://github.com/opentripplanner/otp-ui/commit/b81a7e884671fa2052163c3a9dfe1a149dc3238b), [`d5914ed`](https://github.com/opentripplanner/otp-ui/commit/d5914ed43e0901a0b768f586d26354acd22480f1), [`dbcbbae`](https://github.com/opentripplanner/otp-ui/commit/dbcbbae304185b855f6e985939eb3b1faffdf89c), [`af58491`](https://github.com/opentripplanner/otp-ui/commit/af58491f6a559142372db06808fe0ad7ae86b078), [`712aeb3`](https://github.com/opentripplanner/otp-ui/commit/712aeb359564c7e0bb955b2323d625a517bbd67a), [`43f92f7`](https://github.com/opentripplanner/otp-ui/commit/43f92f73127845172a50b3064391d392035f5cc0), [`b601bf0`](https://github.com/opentripplanner/otp-ui/commit/b601bf0e4147bc5a30e478b58ba1e2c6235de38b), [`72636b2`](https://github.com/opentripplanner/otp-ui/commit/72636b20e27995cc5c218f720978fd9b16e9cf04), [`52c4822`](https://github.com/opentripplanner/otp-ui/commit/52c4822ba2662354510a9ff7456cfebd62c627fb), [`975b4e4`](https://github.com/opentripplanner/otp-ui/commit/975b4e4c9d8092253979797ca32447e7bb686905), [`a1fa597`](https://github.com/opentripplanner/otp-ui/commit/a1fa5979707a1d92d2767b14404d57512c7a4146), [`c4159ab`](https://github.com/opentripplanner/otp-ui/commit/c4159ab1ef6d49f4f53edb04ad90be3437263774), [`9a1b1d9`](https://github.com/opentripplanner/otp-ui/commit/9a1b1d975400f72dbd9c293179faca61b0d5ff7c)]:
  - @opentripplanner/geocoder@3.2.0
  - @opentripplanner/core-utils@18.0.0
