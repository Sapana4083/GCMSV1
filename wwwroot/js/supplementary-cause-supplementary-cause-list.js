// @ts-nocheck
        $(document).ready(function () {
            $('#tblSupplementary').DataTable({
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
                    { extend: 'print', title: 'Supplementary Cause List' },
                    { extend: 'excelHtml5', title: 'Supplementary Cause List' }
                ]
            });
        });

        $("#btnPrint").click(function () { window.print(); });

        $("#btnExcel").click(function () {
            let html = document.getElementById("tblSupplementary").outerHTML;
            let a = document.createElement('a');
            a.href = 'data:application/vnd.ms-excel,' + encodeURIComponent(html);
            a.download = 'SupplementaryCauseList.xls';
            a.click();
        });

        var supModal = new bootstrap.Modal(document.getElementById('supModal'));

        function clearErrors() {
            $("#errHearingDate, #errCaseTypeId, #errCaseNo, #errPurposeId").text('');
        }

        function setCaseNoOptions(html) {
            $("#CaseNo").html(html);
            // Select2 ko refresh karna zaroori hai jab options JS se badle
            if ($("#CaseNo").hasClass("select2-hidden-accessible")) {
                $("#CaseNo").trigger('change.select2');
            }
        }

        function loadCaseNos(caseTypeId, selectedCaseNo, done) {
            setCaseNoOptions('<option value="">Select an option</option>');
            $("#CaseId").val('');

            if (!caseTypeId) {
                if (done) done();
                return;
            }

            $("#caseNoLoader").show();
            $("#CaseNo").prop("disabled", true);
            if ($("#CaseNo").hasClass("select2-hidden-accessible")) {
                $("#CaseNo").prop("disabled", true).trigger('change.select2');
            }

            $.get('/SupplementaryCause/GetCaseNos', { caseTypeId: caseTypeId })
                .done(function (rows) {
                    var html = '<option value="">Select an option</option>';
                    $.each(rows, function (i, r) {
                        var sel = selectedCaseNo && r.value === selectedCaseNo ? ' selected' : '';
                        html += '<option value="' + r.value + '" data-regid="' + (r.caseRegId || '') + '"' + sel + '>' + r.text + '</option>';
                    });
                    setCaseNoOptions(html);
                    if (selectedCaseNo) $("#CaseId").val($("#CaseNo option:selected").data("regid") || '');
                })
                .always(function () {
                    $("#caseNoLoader").hide();
                    $("#CaseNo").prop("disabled", false);
                    if ($("#CaseNo").hasClass("select2-hidden-accessible")) {
                        $("#CaseNo").prop("disabled", false).trigger('change.select2');
                    }
                    if (done) done();
                });
        }

        $("#CaseTypeId").on("change", function () { loadCaseNos($(this).val()); });

        $("#CaseNo").on("change", function () {
            $("#CaseId").val($(this).find("option:selected").data("regid") || '');
        });

        $("#btnAdd").click(function () {
            $("#SupplyCauseListId, #TblSupltyCauseId, #CaseId, #HearingDate, #BenchType").val('');
            $("#CaseTypeId").val('').trigger('change.select2');
            $("#PurposeId").val('').trigger('change.select2');
            setCaseNoOptions('<option value="">Select an option</option>');
            clearErrors();
            supModal.show();
        });

        $(document).on("click", ".edit", function () {
            var id = $(this).data("id");

            $.get('/SupplementaryCause/GetSupplementary', { id: id }, function (d) {
                if (!d) { GCMS.alert("No data returned from server"); return; }

                $("#SupplyCauseListId").val(d.supplyCauseListId);
                $("#TblSupltyCauseId").val(d.tblSupltyCauseId);
                $("#HearingDate").val(d.hearingDate);
                $("#BenchType").val(d.benchType);
                clearErrors();

                supModal.show();

                // Modal open hone ke baad hi Select2 init hoga (shown.bs.modal se),
                // isliye values set karne ke liye chhoti si delay ya event chain use karte hain
                $("#supModal").one("shown.bs.modal", function () {
                    $("#CaseTypeId").val(d.caseTypeId).trigger('change.select2');
                    $("#PurposeId").val(d.purposeId).trigger('change.select2');

                    loadCaseNos(d.caseTypeId, d.caseNo, function () {
                        $("#CaseId").val(d.caseId || $("#CaseNo option:selected").data("regid") || '');
                    });
                });
            });
        });

        $("#btnSave").click(function () {
            var token = $('input[name="__RequestVerificationToken"]').val();
            let isValid = true;
            clearErrors();

            if (!$("#HearingDate").val()) { $("#errHearingDate").text("Hearing Date is required"); isValid = false; }
            if (!$("#CaseTypeId").val()) { $("#errCaseTypeId").text("Case Type is required"); isValid = false; }
            if (!$("#CaseNo").val()) { $("#errCaseNo").text("Case No is required"); isValid = false; }
            if (!$("#PurposeId").val()) { $("#errPurposeId").text("Purpose is required"); isValid = false; }
            if (!isValid) return;

            $.ajax({
                url: '/SupplementaryCause/SaveSupplementary',
                type: 'POST',
                headers: { RequestVerificationToken: token },
                data: {
                    SupplyCauseListId: $("#SupplyCauseListId").val() || 0,
                    TblSupltyCauseId: $("#TblSupltyCauseId").val() || 0,
                    HearingDate: $("#HearingDate").val(),
                    CaseTypeId: $("#CaseTypeId").val(),
                    CaseTypeName: $("#CaseTypeId option:selected").text(),
                    CaseNo: $("#CaseNo").val(),
                    CaseId: $("#CaseId").val(),
                    PurposeId: $("#PurposeId").val(),
                    PurposeName: $("#PurposeId option:selected").text(),
                    BenchType: $("#BenchType").val()
                },
                success: function (r) {
                    if (r.success) { supModal.hide(); location.reload(); }
                    else { GCMS.alert(r.message); }
                },
                error: function () { GCMS.alert("Save Failed"); }
            });
        });
    