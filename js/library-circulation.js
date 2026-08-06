(function (global) {
  "use strict";

  var STATUS = Object.freeze({
    PENDING: "pending",
    APPROVED: "approved",
    LOANED: "loaned",
    RETURN_REQUESTED: "return_requested",
    RETURNED: "returned",
    REJECTED: "rejected",
    CANCELLED: "cancelled",
  });

  var STATUS_LABELS = Object.freeze({
    pending: "Pendiente de aprobación",
    approved: "Aprobado · pendiente de entrega",
    loaned: "Préstamo activo",
    return_requested: "Devolución por confirmar",
    returned: "Devuelto",
    rejected: "Solicitud rechazada",
    cancelled: "Solicitud cancelada",
  });

  var INVENTORY_STATUSES = [STATUS.APPROVED, STATUS.LOANED, STATUS.RETURN_REQUESTED];
  var OPEN_STATUSES = [STATUS.PENDING].concat(INVENTORY_STATUSES);
  var DEFAULT_PROFILES = Object.freeze({
    student: Object.freeze({
      role: "student",
      id: "EST-2026-001",
      name: "Estudiante de prueba",
    }),
    admin: Object.freeze({
      role: "admin",
      id: "ADM-BIB-001",
      name: "Administración de biblioteca",
    }),
  });

  function addBusinessDays(date, numberOfDays) {
    var result = new Date(date.getTime());
    var remaining = numberOfDays;

    while (remaining > 0) {
      result.setDate(result.getDate() + 1);
      var day = result.getDay();
      if (day !== 0 && day !== 6) remaining -= 1;
    }

    return result;
  }

  function create(options) {
    var storage = options.storage;
    var catalog = options.catalog || [];
    var now =
      typeof options.now === "function"
        ? options.now
        : function () {
            return new Date();
          };
    var circulationKey = storage.keys.circulation;
    var sessionKey = storage.keys.session;
    var legacyReservationsKey = storage.keys.reservations;

    function findBook(bookId) {
      return catalog.find(function (book) {
        return book.id === bookId;
      });
    }

    function readRecords() {
      var records = storage.readJson(circulationKey, []);
      if (!Array.isArray(records)) return [];

      return records.filter(function (record) {
        return (
          record &&
          typeof record.id === "string" &&
          Number.isInteger(record.bookId) &&
          findBook(record.bookId)
        );
      });
    }

    function saveRecords(records) {
      if (!storage.writeJson(circulationKey, records)) {
        throw new Error("No fue posible guardar la operación en este navegador.");
      }
      return records;
    }

    function getSession() {
      var stored = storage.readJson(sessionKey, null);
      if (!stored || !DEFAULT_PROFILES[stored.role]) return DEFAULT_PROFILES.student;
      return Object.assign({}, DEFAULT_PROFILES[stored.role]);
    }

    function switchRole(role) {
      var profile = DEFAULT_PROFILES[role];
      if (!profile) throw new Error("Rol de demostración no válido.");
      storage.writeJson(sessionKey, profile);
      return Object.assign({}, profile);
    }

    function requireRole(role) {
      if (getSession().role !== role) {
        throw new Error(
          role === "admin"
            ? "Esta acción está disponible únicamente en el perfil administrativo."
            : "Esta acción está disponible únicamente en el perfil estudiante.",
        );
      }
    }

    function createId() {
      return "mov-" + now().getTime().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
    }

    function isOpen(record) {
      return OPEN_STATUSES.indexOf(record.status) !== -1;
    }

    function commitsInventory(status) {
      return INVENTORY_STATUSES.indexOf(status) !== -1;
    }

    function activeRecordForBook(bookId, studentId) {
      return (
        readRecords().find(function (record) {
          return record.bookId === bookId && record.studentId === studentId && isOpen(record);
        }) || null
      );
    }

    function requestLoan(bookId) {
      requireRole("student");
      var session = getSession();
      var book = findBook(bookId);
      if (!book) throw new Error("El libro ya no forma parte del catálogo.");
      if (book.availableCopies <= 0) throw new Error("No hay copias disponibles para solicitar.");
      if (activeRecordForBook(bookId, session.id))
        throw new Error("Ya tienes una solicitud activa para este libro.");

      var records = readRecords();
      var requestedAt = now().toISOString();
      var record = {
        id: createId(),
        bookId: bookId,
        studentId: session.id,
        studentName: session.name,
        status: STATUS.PENDING,
        requestedAt: requestedAt,
        updatedAt: requestedAt,
      };
      records.push(record);
      saveRecords(records);
      return record;
    }

    function updateRecord(recordId, transition) {
      var records = readRecords();
      var index = records.findIndex(function (record) {
        return record.id === recordId;
      });
      if (index === -1) throw new Error("No se encontró la solicitud.");

      var original = records[index];
      var updated = transition(Object.assign({}, original));
      updated.updatedAt = now().toISOString();
      records[index] = updated;
      saveRecords(records);
      return updated;
    }

    function approve(recordId) {
      requireRole("admin");
      return updateRecord(recordId, function (record) {
        if (record.status !== STATUS.PENDING)
          throw new Error("Solo se pueden aprobar solicitudes pendientes.");
        var book = findBook(record.bookId);
        if (!book || book.availableCopies <= 0)
          throw new Error("Ya no hay copias disponibles para aprobar esta solicitud.");
        book.availableCopies -= 1;
        record.status = STATUS.APPROVED;
        record.approvedAt = now().toISOString();
        record.approvedBy = getSession().id;
        return record;
      });
    }

    function reject(recordId) {
      requireRole("admin");
      return updateRecord(recordId, function (record) {
        if (record.status !== STATUS.PENDING)
          throw new Error("Solo se pueden rechazar solicitudes pendientes.");
        record.status = STATUS.REJECTED;
        record.closedBy = getSession().id;
        return record;
      });
    }

    function registerCheckout(recordId) {
      requireRole("admin");
      return updateRecord(recordId, function (record) {
        if (record.status !== STATUS.APPROVED)
          throw new Error("El préstamo debe estar aprobado antes de registrar la entrega.");
        var checkoutDate = now();
        record.status = STATUS.LOANED;
        record.loanedAt = checkoutDate.toISOString();
        record.dueAt = addBusinessDays(checkoutDate, 8).toISOString();
        record.loanedBy = getSession().id;
        return record;
      });
    }

    function requestReturn(recordId) {
      requireRole("student");
      var session = getSession();
      return updateRecord(recordId, function (record) {
        if (record.studentId !== session.id)
          throw new Error("Este préstamo pertenece a otro estudiante.");
        if (record.status !== STATUS.LOANED)
          throw new Error("Solo puedes solicitar la devolución de un préstamo activo.");
        record.status = STATUS.RETURN_REQUESTED;
        record.returnRequestedAt = now().toISOString();
        return record;
      });
    }

    function confirmReturn(recordId) {
      requireRole("admin");
      return updateRecord(recordId, function (record) {
        if ([STATUS.LOANED, STATUS.RETURN_REQUESTED].indexOf(record.status) === -1) {
          throw new Error("Este movimiento no tiene una devolución pendiente.");
        }
        var book = findBook(record.bookId);
        if (book) book.availableCopies = Math.min(book.totalCopies, book.availableCopies + 1);
        record.status = STATUS.RETURNED;
        record.returnedAt = now().toISOString();
        record.returnedBy = getSession().id;
        return record;
      });
    }

    function cancel(recordId) {
      requireRole("student");
      var session = getSession();
      return updateRecord(recordId, function (record) {
        if (record.studentId !== session.id)
          throw new Error("Esta solicitud pertenece a otro estudiante.");
        if ([STATUS.PENDING, STATUS.APPROVED].indexOf(record.status) === -1) {
          throw new Error("Esta solicitud ya no se puede cancelar.");
        }
        if (commitsInventory(record.status)) {
          var book = findBook(record.bookId);
          if (book) book.availableCopies = Math.min(book.totalCopies, book.availableCopies + 1);
        }
        record.status = STATUS.CANCELLED;
        record.cancelledAt = now().toISOString();
        return record;
      });
    }

    function applyStoredInventory() {
      readRecords().forEach(function (record) {
        if (!commitsInventory(record.status)) return;
        var book = findBook(record.bookId);
        if (book && book.availableCopies > 0) book.availableCopies -= 1;
      });
    }

    function migrateLegacyReservations() {
      var legacy = storage.readJson(legacyReservationsKey, []);
      if (!Array.isArray(legacy) || !legacy.length) return 0;
      var records = readRecords();
      var session = DEFAULT_PROFILES.student;
      var migrated = 0;

      legacy.forEach(function (reservation) {
        if (!reservation || !Number.isInteger(reservation.id) || !findBook(reservation.id)) return;
        var duplicate = records.some(function (record) {
          return (
            record.bookId === reservation.id && record.studentId === session.id && isOpen(record)
          );
        });
        if (duplicate) return;
        var requestedAt = reservation.createdAt || now().toISOString();
        records.push({
          id: createId(),
          bookId: reservation.id,
          studentId: session.id,
          studentName: session.name,
          status: STATUS.PENDING,
          requestedAt: requestedAt,
          updatedAt: requestedAt,
          migratedFromReservation: true,
        });
        migrated += 1;
      });

      if (migrated) saveRecords(records);
      storage.remove(legacyReservationsKey);
      return migrated;
    }

    return Object.freeze({
      status: STATUS,
      statusLabels: STATUS_LABELS,
      getSession: getSession,
      switchRole: switchRole,
      list: readRecords,
      isOpen: isOpen,
      commitsInventory: commitsInventory,
      activeRecordForBook: activeRecordForBook,
      requestLoan: requestLoan,
      approve: approve,
      reject: reject,
      registerCheckout: registerCheckout,
      requestReturn: requestReturn,
      confirmReturn: confirmReturn,
      cancel: cancel,
      applyStoredInventory: applyStoredInventory,
      migrateLegacyReservations: migrateLegacyReservations,
    });
  }

  global.LibraryCirculationCore = Object.freeze({
    create: create,
    status: STATUS,
    statusLabels: STATUS_LABELS,
    addBusinessDays: addBusinessDays,
  });
})(window);
