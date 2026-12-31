// @ts-nocheck
        // ── Init ─────────────────────────────────────────────
        $(document).ready(function() {

            $('#tblCaseType').DataTable({

                dom: 'lBfrtip',

                responsive: true,
                autoWidth: false,

                pageLength: 10,

                lengthMenu: [
                    [10, 25, 50, 100],
                    [10, 25, 50, 100]
                ],

                paging: true,
                searching: true,
                ordering: true,
                info: true,

                columnDefs: [{
                    responsivePriority: 1,
                    targets: 7
                },
                {
                    responsivePriority: 2,
                    targets: 0
                }
                ],

                buttons: [{
                    extend: 'print',
                    title: 'Case Type Master'
                },
                {
                    extend: 'excelHtml5',
                    title: 'Case Type Master'
                }
                ]
            });

        });
        $("#btnPrint").click(function() {

            window.print();

        });

        $("#btnExcel").click(function() {

            let table = document.getElementById("tblCaseType");

            let html = table.outerHTML;

            let url = 'data:application/vnd.ms-excel,' +
                encodeURIComponent(html);

            let a = document.createElement('a');

            a.href = url;
            a.download = 'CaseTypeMaster.xls';

            a.click();

        });

        var caseTypeModal = new bootstrap.Modal(
            document.getElementById('caseTypeModal')
        );

        // ── Add Case Type ─────────────────────────────────────
        $("#btnAddCaseType").click(function() {
            $("#CaseTypeMastId").val('');
            $("#CaseCode").val('');
            $("#CaseType").val('');
            $("#CaseTypeEng").val('');
            $("#OrderLevel").val('');
            $("#CtypeAbbr").val('');
            $("#CaseGroupCode").val('');
            $("#CaseTypeGroup").val('');
            $("#CaseGroup").val('');
            $("#RbId").val('');
            $("#errCaseCode").text('');
            $("#errCaseType").text('');
            $("#errCaseTypeEng").text('');
            $("#errOrderLevel").text('');
            $("#InActive").prop("checked", false);
            caseTypeModal.show();
        });

        

        // ── Edit Case Type ────────────────────────────────────
        $(document).on("click", ".edit", function() {
            var id = $(this).data("id");

            $.ajax({
                url: '/CourtMaster/GetCaseType',
                type: 'GET',
                data: {
                    id: id
                },
                success: function(data) {

                    console.log(data);

                    if (!data) {
                        GCMS.alert("No data returned from server");
                        return;
                    }

                    $("#CaseTypeMastId").val(data.caseTypeMastId);
                    $("#CaseCode").val(data.caseCode);
                    $("#CaseType").val(data.caseType);
                    $("#CaseTypeEng").val(data.caseTypeEng);
                    $("#OrderLevel").val(data.orderLevel);
                    $("#CtypeAbbr").val(data.ctypeAbbr);
                    $("#CaseGroupCode").val(data.caseGroupCode);
                    $("#CaseTypeGroup").val(data.caseTypeGroup);
                    $("#CaseGroup").val(data.caseGroup);
                    $("#RbId").val(data.rbId);
                    $("#InActive").prop(
                        "checked",
                        data.inActive === "T"
                    );
                    $("#errCaseCode").text('');
                    $("#errCaseType").text('');
                    $("#errCaseTypeEng").text('');
                    $("#errOrderLevel").text('');
                    caseTypeModal.show();
                }
            });
        });

        // ── Save Case Type ────────────────────────────────────
        $("#btnSave").click(function() {

            var token = $('input[name="__RequestVerificationToken"]').val();
            let isValid = true;

            $("#errCaseCode").text('');
            $("#errCaseType").text('');
            $("#errCaseTypeEng").text('');
            $("#errOrderLevel").text('');

            if ($("#CaseCode").val().trim() === "") {
                $("#errCaseCode").text("Case Code is required");
                isValid = false;
            }

            if ($("#CaseType").val().trim() === "") {
                $("#errCaseType").text("Case Type is required");
                isValid = false;
            }

            if ($("#CaseTypeEng").val().trim() === "") {
                $("#errCaseTypeEng").text("Case Type (English) is required");
                isValid = false;
            }

            if ($("#OrderLevel").val().trim() === "") {
                $("#errOrderLevel").text("Order Level is required");
                isValid = false;
            }

            if (!isValid)
                return;

            
            $.ajax({
                url: '/CourtMaster/SaveCaseType',
                type: 'POST',
                headers: {
                    RequestVerificationToken: token
                },
                data: {
                    CaseTypeMastId: $("#CaseTypeMastId").val() || 0,
                    CaseCode: $("#CaseCode").val(),
                    CaseType: $("#CaseType").val(),
                    CaseTypeEng: $("#CaseTypeEng").val(),
                    OrderLevel: $("#OrderLevel").val(),
                    CtypeAbbr: $("#CtypeAbbr").val(),
                    CaseGroupCode: $("#CaseGroupCode").val(),
                    CaseTypeGroup: $("#CaseTypeGroup").val(),
                    CaseGroup: $("#CaseGroup").val(),
                    RbId: $("#RbId").val(),
                    InActive: $("#InActive").is(":checked") ? "T" : "F"
                },

                success: function(r) {
                    if (r.success) {
                        caseTypeModal.hide();
                        location.reload();
                    } else {
                        GCMS.alert(r.message);
                    }
                },
                error: function() {
                    GCMS.alert("Save Failed");
                }
            });
        });

    