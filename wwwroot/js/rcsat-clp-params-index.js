// @ts-nocheck
        var clpTable = null;

        function escapeHtml(value) {
            return String(value || "")
                .replace(/&/g, "&amp;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#39;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;");
        }

        function buildRow(item, index) {
            var isActive = item.isActive === 'T' || item.isActive === 'Y';
            return '<tr>'
                + '<td>' + (index + 1) + '</td>'
                + '<td>' + escapeHtml(item.docNo) + '</td>'
                + '<td>' + (item.docDt ? item.docDt.slice(0, 10) : '') + '</td>'
                + '<td>' + escapeHtml(item.causeListType) + '</td>'
                + '<td>' + (item.ccLimit != null ? item.ccLimit : '') + '</td>'
                + '<td>' + escapeHtml(item.courtCode) + '</td>'
                + '<td>' + escapeHtml(item.remarks) + '</td>'
                + '<td>' + (isActive ? '<span class="badge bg-secondary">Inactive</span>' : '<span class="badge bg-success">Active</span>') + '</td>'
                + '</tr>';
        }

        function initDataTable() {
            if (clpTable) { clpTable.destroy(); clpTable = null; }

            clpTable = $('#tblClpParams').DataTable({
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
                    { extend: 'print', title: 'RCSAT Cases In Cause List' },
                    { extend: 'excelHtml5', title: 'RCSAT Cases In Cause List' }
                ]
            });
        }

        $("#btnSearch").click(function () {
            var fromDate = $("#FromDate").val();
            var toDate = $("#ToDate").val();
            let isValid = true;

            $("#errFromDate, #errToDate").text('');

            if (!fromDate) { $("#errFromDate").text("From Date is required"); isValid = false; }
            if (!toDate) { $("#errToDate").text("To Date is required"); isValid = false; }
            if (!isValid) return;

            $.get('/RcsatClpParams/Search', { fromDate: fromDate, toDate: toDate }, function (r) {
                if (clpTable) { clpTable.destroy(); clpTable = null; }

                if (!r.success) {
                    $("#clpRows").html('<tr><td colspan="8" class="text-center text-danger py-4">' + escapeHtml(r.message) + '</td></tr>');
                    return;
                }

                if (!r.data || r.data.length === 0) {
                    $("#clpRows").html('<tr><td colspan="8" class="text-center text-muted py-4">No records found.</td></tr>');
                    return;
                }

                $("#clpRows").html(r.data.map(buildRow).join(""));
                initDataTable();
            }).fail(function () {
                GCMS.alert("Unable to fetch data.");
            });
        });

        $("#btnClear").click(function () {
            $("#FromDate, #ToDate").val('');
            $("#errFromDate, #errToDate").text('');
            if (clpTable) { clpTable.destroy(); clpTable = null; }
            $("#clpRows").html('<tr><td colspan="8" class="text-center text-muted py-4">Select From Date and To Date, then click Search.</td></tr>');
        });

        $("#btnPrint").click(function () { window.print(); });

        $("#btnExcel").click(function () {
            let html = document.getElementById("tblClpParams").outerHTML;
            let a = document.createElement('a');
            a.href = 'data:application/vnd.ms-excel,' + encodeURIComponent(html);
            a.download = 'RcsatClpParams.xls';
            a.click();
        });
    