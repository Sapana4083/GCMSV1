// @ts-nocheck
        $(function () {
            var $rows = $("#hearingCauseRows");
            var privateAdvocateOptions = JSON.parse(document.getElementById("hearingCauseListConfig").textContent);
            var currentRows = [];
            var hearingModal = new bootstrap.Modal(document.getElementById('hearingEditModal'));
            var hearingDataTable = null;

            function formatDate(value) {
                if (!value) return "";
                return String(value).slice(0, 10);
            }

            function escapeHtml(value) {
                return String(value || "")
                    .replace(/&/g, "&amp;")
                    .replace(/"/g, "&quot;")
                    .replace(/'/g, "&#39;")
                    .replace(/</g, "&lt;")
                    .replace(/>/g, "&gt;");
            }

            function buildRow(row, index) {
                var isStay = row.isStay === true || String(row.isStay).toLowerCase() === "true";
                var isReply = row.isReply === true || String(row.isReply).toLowerCase() === "true";

                return '<tr data-index="' + index + '">'
                    + '<td>' + (index + 1) + '</td>'
                    + '<td>' + escapeHtml(row.caseNumber) + '</td>'
                    + '<td>' + escapeHtml(row.parentCaseNumber) + '</td>'
                    + '<td>' + escapeHtml(row.purpose) + '</td>'
                    + '<td>' + formatDate(row.hearingDate) + '</td>'
                    + '<td>' + escapeHtml(row.appellantName) + '</td>'
                    + '<td>' + escapeHtml(row.advocateName) + '</td>'
                    + '<td>' + (isStay ? '<span class="badge bg-success">Yes</span>' : '<span class="badge bg-secondary">No</span>') + '</td>'
                    + '<td>' + (isReply ? '<span class="badge bg-success">Yes</span>' : '<span class="badge bg-secondary">No</span>') + '</td>'
                    + '<td>'
                    + '<button type="button" class="btn btn-default waves-effect waves-light edit-row" data-index="' + index + '" title="Click to edit record.">'
                    + '<i class="bi bi-pencil-square"></i>'
                    + '</button>'
                    + '</td>'
                    + '</tr>';
            }

            

            function initDataTable() {
                if (hearingDataTable) {
                    hearingDataTable.destroy();
                    hearingDataTable = null;
                }

                hearingDataTable = $('#tblHearingCauseList').DataTable({
                    dom: 'lBfrtip',
                    responsive: true,
                    autoWidth: false,
                    pageLength: 10,
                    lengthMenu: [[10, 25, 50, 100], [10, 25, 50, 100]],
                    paging: true,
                    searching: true,
                    ordering: true,
                    info: true,
                    buttons: [
                        { extend: 'print', title: 'Multiple Hearing Cause List' },
                        { extend: 'excelHtml5', title: 'Multiple Hearing Cause List' }
                    ]
                });

            }

            function renderTable() {
                if (hearingDataTable) {
                    hearingDataTable.destroy();
                    hearingDataTable = null;
                }

                if (currentRows.length === 0) {
                    $rows.html('<tr><td colspan="10" class="text-center text-muted py-4">No hearing cause list found.</td></tr>');
                    return;
                }

                $rows.html(currentRows.map(buildRow).join(""));
                initDataTable();
            }

            function loadCauseList() {
                var hearingDate = $("#hearingDate").val();
                var benchTypeId = $("#benchTypeId").val();

                if (!hearingDate || !benchTypeId) {
                    currentRows = [];
                    if (hearingDataTable) {
                        hearingDataTable.destroy();
                        hearingDataTable = null;
                    }
                    $rows.html('<tr><td colspan="10" class="text-center text-muted py-4">Select hearing date, bench no and cause list type.</td></tr>');
                    return;
                }

                $.getJSON("/HearingCauseList/GetHearingCauseList", {
                    hearingDate: hearingDate,
                    benchTypeId: benchTypeId,
                    causeListType: $("#causeListType").val()
                }).done(function (data) {
                    currentRows = data || [];
                    renderTable();
                }).fail(function () {
                    GCMS.alert("Unable to load hearing cause list.");
                });
            }

            $("#hearingDate, #benchTypeId, #causeListType").on("change", loadCauseList);

            $("#btnPrint").on("click", function () {
                window.print();
            });

            // ── Open Edit Modal ───────────────────────────────
            $(document).on("click", ".edit-row", function () {
                var index = $(this).data("index");
                var row = currentRows[index];
                if (!row) return;

                var isStay = row.isStay === true || String(row.isStay).toLowerCase() === "true";
                var isReply = row.isReply === true || String(row.isReply).toLowerCase() === "true";

                $("#modalCaseId").val(row.caseId);
                $("#modalCauseListId").val(row.causeListId);
                $("#modalTcsatMultHerId").val(row.tcsatMultHerId);

                $("#modalCaseNumber").val(row.caseNumber);
                $("#modalAppellantName").val(row.appellantName);
                $("#modalAdvocateName").val(row.advocateName);
                $("#modalHearingDate").val(formatDate(row.hearingDate));
                $("#modalPurchaseDate").val(formatDate(row.purchaseDate));

                $("#modalIsStay").prop("checked", isStay);
                $("#modalStayDate").prop("disabled", !isStay).val(isStay ? formatDate(row.stayDate) : "");

                $("#modalIsReply").prop("checked", isReply);
                $("#modalReplyDate").prop("disabled", !isReply).val(isReply ? formatDate(row.replyDate) : "");

                       var options = '<option value="">Select an option</option>';
        privateAdvocateOptions.forEach(function (adv) {
            var selected = String(adv.value) === String(row.privateAdvocateName || "") ? " selected" : "";
            options += '<option value="' + escapeHtml(adv.value) + '"' + selected + '>' + escapeHtml(adv.text) + '</option>';
        });
        $("#modalPrivateAdvocateId").html(options);

                $("#hearingEditModal").data("row-index", index);
                hearingModal.show();
            });

            $("#modalIsStay").on("change", function () {
                var checked = $(this).is(":checked");
                $("#modalStayDate").prop("disabled", !checked);
                if (!checked) $("#modalStayDate").val("");
            });

            $("#modalIsReply").on("change", function () {
                var checked = $(this).is(":checked");
                $("#modalReplyDate").prop("disabled", !checked);
                if (!checked) $("#modalReplyDate").val("");
            });

                   $("#btnSaveRow").on("click", function () {

            var rowData = {
                causeListId: Number($("#modalCauseListId").val()) || 0,
                tcsatMultHerId: Number($("#modalTcsatMultHerId").val()) || 0,
                caseId: Number($("#modalCaseId").val()),
                hearingDate: $("#modalHearingDate").val() || null,
                stayDate: $("#modalStayDate").val() || null,
                replyDate: $("#modalReplyDate").val() || null,
                purchaseDate: $("#modalPurchaseDate").val() || null,
                isStay: $("#modalIsStay").is(":checked"),
                isReply: $("#modalIsReply").is(":checked"),
                privateAdvocateName: $("#modalPrivateAdvocateId").val() || null   // ✅ Number() hataya, naam string bhej rahe hain
            };

            $.ajax({
                url: "/HearingCauseList/SaveRows",
                method: "POST",
                contentType: "application/json",
                headers: {
                    RequestVerificationToken: $('input[name="__RequestVerificationToken"]').val()
                },
                data: JSON.stringify({
                    hearingDate: $("#hearingDate").val() || null,
                    benchNo: $("#benchTypeId").val() || null,
                    causeListType: $("#causeListType").val() || null,
                    rows: [rowData]
                })
            }).done(function (response) {
                if (response.success) {
                    hearingModal.hide();
                    loadCauseList();
                } else {
                    GCMS.alert(response.message || "Save failed.");
                }
            }).fail(function () {
                GCMS.alert("Unable to save hearing cause list.");
            });
        });

            if ($("#hearingDate").val() && $("#benchTypeId").val()) {
                loadCauseList();
            }
        });
    