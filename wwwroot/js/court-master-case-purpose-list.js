// @ts-nocheck
        $(document).ready(function () {

            $('#tblCasePurpose').DataTable({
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
                    { extend: 'print', title: 'Case Purpose Master' },
                    { extend: 'excelHtml5', title: 'Case Purpose Master' }
                ]
            });

        });

        $("#btnPrint").click(function () {
            window.print();
        });

        $("#btnExcel").click(function () {
            let table = document.getElementById("tblCasePurpose");
            let html = table.outerHTML;
            let url = 'data:application/vnd.ms-excel,' + encodeURIComponent(html);
            let a = document.createElement('a');
            a.href = url;
            a.download = 'CasePurposeMaster.xls';
            a.click();
        });

        var casePurposeModal = new bootstrap.Modal(
            document.getElementById('casePurposeModal')
        );

        function clearForm() {
            $("#CasePurposeMastId").val('');
            $("#CasePurposeCode").val('');
            $("#CasePurposeName").val('');
            $("#CasePurposeGroup").val('');
            $("#CasePurposeDescription").val('');
            $("#CasePurposeEng").val('');
            $("#PurposeSubGroup").val('');
            $("#OrderLevel").val('');
            $("#IsComplete").val('');
            $("#RbId").val('');
            $("#InActive").prop("checked", false);
            $("#errCasePurposeCode").text('');
            $("#errCasePurposeName").text('');
            $("#errCasePurposeGroup").text('');
            $("#errCasePurposeEng").text('');
            $("#errOrderLevel").text('');
        }

        // ── Add ─────────────────────────────────────────
        $("#btnAddCasePurpose").click(function () {
            clearForm();
            casePurposeModal.show();
        });

        // ── Edit ────────────────────────────────────────
        $(document).on("click", ".edit", function () {
            var id = $(this).data("id");

            $.ajax({
                url: '/CourtMaster/GetCasePurpose',
                type: 'GET',
                data: { id: id },
                success: function (data) {
                    if (!data) {
                        GCMS.alert("No data returned from server");
                        return;
                    }

                    $("#CasePurposeMastId").val(data.casePurposeMastId);
                    $("#CasePurposeCode").val(data.casePurposeCode);
                    $("#CasePurposeName").val(data.casePurposeName);
                    $("#CasePurposeGroup").val(data.casePurposeGroup);
                    $("#CasePurposeDescription").val(data.casePurposeDescription);
                    $("#CasePurposeEng").val(data.casePurposeEng);
                    $("#PurposeSubGroup").val(data.purposeSubGroup);
                    $("#OrderLevel").val(data.orderLevel);
                    $("#IsComplete").val(data.isComplete);
                    $("#RbId").val(data.rbId);
                    $("#InActive").prop("checked", data.inActive === "T");

                    casePurposeModal.show();
                }
            });
        });

        // ── Save ────────────────────────────────────────
        $("#btnSave").click(function () {

            var token = $('input[name="__RequestVerificationToken"]').val();
            let isValid = true;

            $("#errCasePurposeCode").text('');
            $("#errCasePurposeName").text('');
            $("#errCasePurposeGroup").text('');
            $("#errCasePurposeEng").text('');
            $("#errOrderLevel").text('');

            if ($("#CasePurposeCode").val().trim() === "") {
                $("#errCasePurposeCode").text("Code is required");
                isValid = false;
            }

            if ($("#CasePurposeName").val().trim() === "") {
                $("#errCasePurposeName").text("Case Purpose is required");
                isValid = false;
            }

            if ($("#CasePurposeGroup").val() === "" || $("#CasePurposeGroup").val() === null) {
                $("#errCasePurposeGroup").text("Case Purpose Group is required");
                isValid = false;
            }

            if ($("#CasePurposeEng").val().trim() === "") {
                $("#errCasePurposeEng").text("Case Purpose English is required");
                isValid = false;
            }

            if ($("#OrderLevel").val().trim() === "") {
                $("#errOrderLevel").text("Order Level is required");
                isValid = false;
            }

            if (!isValid) return;

            $.ajax({
    url: '/CourtMaster/SaveCasePurpose',
    type: 'POST',
    headers: { RequestVerificationToken: token },
    data: {
        CasePurposeMastId: $("#CasePurposeMastId").val() || 0,
        CasePurposeCode: $("#CasePurposeCode").val(),
        CasePurposeName: $("#CasePurposeName").val(),
        CasePurposeGroup: $("#CasePurposeGroup").val(),
        CasePurposeDescription: $("#CasePurposeDescription").val(),
        CasePurposeEng: $("#CasePurposeEng").val(),
        PurposeSubGroup: $("#PurposeSubGroup").val(),
        OrderLevel: $("#OrderLevel").val(),
        IsComplete: $("#IsComplete").val(),
        RbId: $("#RbId").val(),
        InActive: $("#InActive").is(":checked") ? "T" : "F"
    },
    success: function (r) {
        console.log("SUCCESS RESPONSE:", r);
        GCMS.alert(JSON.stringify(r));
    },
    error: function (xhr, status, err) {
        console.log("XHR STATUS:", xhr.status);
        console.log("XHR RESPONSE:", xhr.responseText);
        GCMS.alert("AJAX ERROR: " + xhr.status + " - " + xhr.responseText);
    }
});
        });

    