(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-FARMER u101)
(define-constant ERR-INVALID-FIELD u102)
(define-constant ERR-INVALID-PESTICIDE u103)
(define-constant ERR-INVALID-QUANTITY u104)
(define-constant ERR-INVALID-DATE u105)
(define-constant ERR-INVALID-HASH u106)
(define-constant ERR-LOG-ALREADY-EXISTS u107)
(define-constant ERR-LOG-NOT-FOUND u108)
(define-constant ERR-INVALID-TIMESTAMP u109)
(define-constant ERR-COMPLIANCE-FAIL u110)
(define-constant ERR-INVALID-LOCATION u111)
(define-constant ERR-INVALID-WEATHER u112)
(define-constant ERR-INVALID-APPLICATOR u113)
(define-constant ERR-MAX-LOGS-EXCEEDED u114)
(define-constant ERR-INVALID-STATUS u115)
(define-constant ERR-INVALID-CURRENCY u116)
(define-constant ERR-INVALID-DOSE u117)
(define-constant ERR-INVALID-METHOD u118)
(define-constant ERR-INVALID-PROTECTIVE-GEAR u119)
(define-constant ERR-INVALID-REENTRY-INTERVAL u120)

(define-data-var next-log-id uint u0)
(define-data-var max-logs uint u100000)
(define-data-var logging-fee uint u100)
(define-data-var compliance-contract (optional principal) none)
(define-data-var farm-registry-contract (optional principal) none)
(define-data-var pesticide-registry-contract (optional principal) none)

(define-map application-logs
  uint
  {
    farmer: principal,
    field-id: uint,
    pesticide-id: uint,
    quantity: uint,
    dose: uint,
    application-date: uint,
    data-hash: (buff 32),
    timestamp: uint,
    location: (string-utf8 100),
    weather: (string-utf8 50),
    applicator: principal,
    method: (string-utf8 50),
    protective-gear: bool,
    reentry-interval: uint,
    status: bool,
    currency: (string-utf8 10)
  }
)

(define-map logs-by-farmer
  principal
  (list 100 uint))

(define-map logs-by-field
  uint
  (list 100 uint))

(define-map log-updates
  uint
  {
    update-quantity: uint,
    update-dose: uint,
    update-timestamp: uint,
    updater: principal
  }
)

(define-read-only (get-log (id uint))
  (map-get? application-logs id)
)

(define-read-only (get-log-updates (id uint))
  (map-get? log-updates id)
)

(define-read-only (get-logs-by-farmer (farmer principal))
  (default-to (list) (map-get? logs-by-farmer farmer))
)

(define-read-only (get-logs-by-field (field uint))
  (default-to (list) (map-get? logs-by-field field))
)

(define-private (validate-farmer (farmer principal))
  (if (is-eq farmer tx-sender)
      (ok true)
      (err ERR-INVALID-FARMER))
)

(define-private (validate-field (field uint))
  (if (> field u0)
      (ok true)
      (err ERR-INVALID-FIELD))
)

(define-private (validate-pesticide (pesticide uint))
  (if (> pesticide u0)
      (ok true)
      (err ERR-INVALID-PESTICIDE))
)

(define-private (validate-quantity (quantity uint))
  (if (> quantity u0)
      (ok true)
      (err ERR-INVALID-QUANTITY))
)

(define-private (validate-dose (dose uint))
  (if (> dose u0)
      (ok true)
      (err ERR-INVALID-DOSE))
)

(define-private (validate-date (date uint))
  (if (>= date block-height)
      (ok true)
      (err ERR-INVALID-DATE))
)

(define-private (validate-hash (hash (buff 32)))
  (if (is-eq (len hash) u32)
      (ok true)
      (err ERR-INVALID-HASH))
)

(define-private (validate-location (loc (string-utf8 100)))
  (if (and (> (len loc) u0) (<= (len loc) u100))
      (ok true)
      (err ERR-INVALID-LOCATION))
)

(define-private (validate-weather (weather (string-utf8 50)))
  (if (<= (len weather) u50)
      (ok true)
      (err ERR-INVALID-WEATHER))
)

(define-private (validate-applicator (applicator principal))
  (ok true)
)

(define-private (validate-method (method (string-utf8 50)))
  (if (<= (len method) u50)
      (ok true)
      (err ERR-INVALID-METHOD))
)

(define-private (validate-protective-gear (gear bool))
  (ok true)
)

(define-private (validate-reentry-interval (interval uint))
  (if (> interval u0)
      (ok true)
      (err ERR-INVALID-REENTRY-INTERVAL))
)

(define-private (validate-currency (cur (string-utf8 10)))
  (if (or (is-eq cur "STX") (is-eq cur "USD"))
      (ok true)
      (err ERR-INVALID-CURRENCY))
)

(define-private (check-compliance (pesticide uint) (quantity uint) (field uint))
  (ok true)
)

(define-public (set-compliance-contract (contract principal))
  (begin
    (asserts! (is-eq tx-sender contract-caller) (err ERR-NOT-AUTHORIZED))
    (var-set compliance-contract (some contract))
    (ok true)
  )
)

(define-public (set-farm-registry-contract (contract principal))
  (begin
    (asserts! (is-eq tx-sender contract-caller) (err ERR-NOT-AUTHORIZED))
    (var-set farm-registry-contract (some contract))
    (ok true)
  )
)

(define-public (set-pesticide-registry-contract (contract principal))
  (begin
    (asserts! (is-eq tx-sender contract-caller) (err ERR-NOT-AUTHORIZED))
    (var-set pesticide-registry-contract (some contract))
    (ok true)
  )
)

(define-public (set-max-logs (new-max uint))
  (begin
    (asserts! (is-some (var-get compliance-contract)) (err ERR-NOT-AUTHORIZED))
    (var-set max-logs new-max)
    (ok true)
  )
)

(define-public (set-logging-fee (new-fee uint))
  (begin
    (asserts! (is-some (var-get compliance-contract)) (err ERR-NOT-AUTHORIZED))
    (var-set logging-fee new-fee)
    (ok true)
  )
)

(define-public (log-application
  (field-id uint)
  (pesticide-id uint)
  (quantity uint)
  (dose uint)
  (application-date uint)
  (data-hash (buff 32))
  (location (string-utf8 100))
  (weather (string-utf8 50))
  (applicator principal)
  (method (string-utf8 50))
  (protective-gear bool)
  (reentry-interval uint)
  (currency (string-utf8 10))
)
  (let (
        (next-id (var-get next-log-id))
        (farmer tx-sender)
      )
    (asserts! (< next-id (var-get max-logs)) (err ERR-MAX-LOGS-EXCEEDED))
    (try! (validate-farmer farmer))
    (try! (validate-field field-id))
    (try! (validate-pesticide pesticide-id))
    (try! (validate-quantity quantity))
    (try! (validate-dose dose))
    (try! (validate-date application-date))
    (try! (validate-hash data-hash))
    (try! (validate-location location))
    (try! (validate-weather weather))
    (try! (validate-applicator applicator))
    (try! (validate-method method))
    (try! (validate-protective-gear protective-gear))
    (try! (validate-reentry-interval reentry-interval))
    (try! (validate-currency currency))
    (try! (check-compliance pesticide-id quantity field-id))
    (try! (stx-transfer? (var-get logging-fee) tx-sender (unwrap! (var-get compliance-contract) (err ERR-NOT-AUTHORIZED))))
    (map-set application-logs next-id
      {
        farmer: farmer,
        field-id: field-id,
        pesticide-id: pesticide-id,
        quantity: quantity,
        dose: dose,
        application-date: application-date,
        data-hash: data-hash,
        timestamp: block-height,
        location: location,
        weather: weather,
        applicator: applicator,
        method: method,
        protective-gear: protective-gear,
        reentry-interval: reentry-interval,
        status: true,
        currency: currency
      }
    )
    (map-set logs-by-farmer farmer (cons next-id (default-to (list) (map-get? logs-by-farmer farmer))))
    (map-set logs-by-field field-id (cons next-id (default-to (list) (map-get? logs-by-field field-id))))
    (var-set next-log-id (+ next-id u1))
    (print { event: "application-logged", id: next-id })
    (ok next-id)
  )
)

(define-public (update-log
  (log-id uint)
  (new-quantity uint)
  (new-dose uint)
)
  (let ((log (map-get? application-logs log-id)))
    (match log
      l
        (begin
          (asserts! (is-eq (get farmer l) tx-sender) (err ERR-NOT-AUTHORIZED))
          (try! (validate-quantity new-quantity))
          (try! (validate-dose new-dose))
          (try! (check-compliance (get pesticide-id l) new-quantity (get field-id l)))
          (map-set application-logs log-id
            (merge l {
              quantity: new-quantity,
              dose: new-dose,
              timestamp: block-height
            })
          )
          (map-set log-updates log-id
            {
              update-quantity: new-quantity,
              update-dose: new-dose,
              update-timestamp: block-height,
              updater: tx-sender
            }
          )
          (print { event: "log-updated", id: log-id })
          (ok true)
        )
      (err ERR-LOG-NOT-FOUND)
    )
  )
)

(define-public (get-log-count)
  (ok (var-get next-log-id))
)