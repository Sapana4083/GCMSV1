// @ts-nocheck
        $(document).ready(function () {

            var causeListTable;
            var loadTimer = null;
            var requestSeq = 0;

            var COLUMN_TITLES = [
                'S. No.', 'Case No', 'Appellant Name', 'Appellant Advocate', 'Subject',
                'Case Type', 'Private Party', 'Case Purpose', 'Hearing Date'
            ];

            function esc(value) {
                return String(value == null ? '' : value)
                    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
            }

            function todayLocal() {
                var d = new Date();
                return d.getFullYear() + '-'
                    + String(d.getMonth() + 1).padStart(2, '0') + '-'
                    + String(d.getDate()).padStart(2, '0');
            }

            function clearErrors() {
                $("#errHearingDate, #errCauseListType, #errDocDate").text('');
            }

            causeListTable = $('#tblCauseListResult').DataTable({
                dom: 'lBfrtip',
                responsive: true,
                autoWidth: false,
                pageLength: 10,
                lengthMenu: [[10, 25, 50, 100], [10, 25, 50, 100]],
                paging: true,
                searching: true,
                ordering: true,
                info: true,
                language: { emptyTable: "No cause list found for the selected hearing date." },
                buttons: [
                    { extend: 'print', title: 'Generated Cause List' },
                    { extend: 'excelHtml5', title: 'Generated Cause List' }
                ]
            });


            // ── Load list (SP Action 1: hearing date + court code) ──
            function loadGeneratedList() {

                var hearingDate = $("#HearingDate").val();

                if (!hearingDate) {
                    causeListTable.clear().draw();
                    $("#TotalCount").val(0);
                    return;
                }

                var mySeq = ++requestSeq;

                $.ajax({
                    url: '/CauseListProcess/GetGeneratedList',
                    type: 'GET',
                    data: { hearingDate: hearingDate },

                    success: function (r) {

                        if (mySeq !== requestSeq) return;   // purani request ignore

                        causeListTable.clear();

                        if (!r || !r.success) {
                            causeListTable.draw();
                            $("#TotalCount").val(0);
                            GCMS.alert((r && r.message) || "Unable to load cause list.");
                            return;
                        }

                        var rows = (r.data || []).map(function (row, i) {
                            return [
                                i + 1,
                                esc(row.caseNo),
                                esc(row.appellantName),
                                esc(row.appellantAdvocate),
                                esc(row.subject),
                                esc(row.caseType),
                                esc(row.privateParty),
                                esc(row.purpose),
                                esc(row.causeListDate)
                            ];
                        });

                        causeListTable.rows.add(rows).draw();
                        $("#TotalCount").val(r.total != null ? r.total : rows.length);
                    },

                    error: function () {
                        if (mySeq !== requestSeq) return;
                        $("#TotalCount").val(0);
                        GCMS.alert("Unable to load cause list.");
                    }
                });
            }

            // Hearing Date badalte hi list fetch
            $("#HearingDate").on("change", function () {
                clearTimeout(loadTimer);
                loadTimer = setTimeout(loadGeneratedList, 300);
            });

            // ── Generate (SP Action 2) ──────────────────────────
            $("#btnGenerate").on("click", function () {

                var token = $('input[name="__RequestVerificationToken"]').val();
                var isValid = true;

                clearErrors();

                var hearingDate = $("#HearingDate").val();
                var causeListType = $("#CauseListType").val();
                var docDate = $("#DocDate").val();

                if (!hearingDate) { $("#errHearingDate").text("Hearing Date is required"); isValid = false; }
                if (!causeListType) { $("#errCauseListType").text("Cause List Type is required"); isValid = false; }
                if (!docDate) { $("#errDocDate").text("Doc Date is required"); isValid = false; }

                if (!isValid) return;

                GCMS.confirm("Are you sure you want to generate the cause list?", function () {
                    $("#btnGenerate").prop("disabled", true);

                    $.ajax({
                        url: '/CauseListProcess/Generate',
                        type: 'POST',
                        headers: { RequestVerificationToken: token },
                        data: {
                            DocId: $("#DocId").val(),
                            HearingDate: hearingDate,
                            CauseListType: causeListType,
                            DocDate: docDate
                        },
                        success: function (r) {
                            GCMS.alert(r.message);
                            if (r.success) loadGeneratedList();
                        },
                        error: function () {
                            GCMS.alert("Generation Failed");
                        },
                        complete: function () {
                            $("#btnGenerate").prop("disabled", false);
                        }
                    });
                });
            });

            // ── New ─────────────────────────────────────────────
            $("#btnNew").on("click", function () {
                $("#HearingDate").val(todayLocal());
                $("#CauseListType").val("R");
                clearErrors();
                loadGeneratedList();
            });

            // ── Print ───────────────────────────────────────────
            $("#btnPrint").on("click", function () {
                window.print();
            });

            // ── Excel (saari rows) ──────────────────────────────
            $("#btnExcel").on("click", function () {

                var data = causeListTable.rows({ search: 'applied' }).data().toArray();

                if (data.length === 0) {
                    GCMS.alert("No data to export.");
                    return;
                }

                var html = '<table border="1"><thead><tr>'
                    + COLUMN_TITLES.map(function (t) { return '<th>' + esc(t) + '</th>'; }).join('')
                    + '</tr></thead><tbody>'
                    + data.map(function (row) {
                        return '<tr>' + row.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>';
                    }).join('')
                    + '</tbody></table>';

                var url = 'data:application/vnd.ms-excel;charset=utf-8,\uFEFF' + encodeURIComponent(html);
                var a = document.createElement('a');
                a.href = url;
                a.download = 'GeneratedCauseList.xls';
                a.click();
            });

            // ── Page khulte hi list fetch ───────────────────────
            loadGeneratedList();

        });

    