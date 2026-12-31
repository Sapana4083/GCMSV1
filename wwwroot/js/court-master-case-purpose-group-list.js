// @ts-nocheck
        // ── Init ─────────────────────────────────────────────
        $(document).ready(function() {

            $('#tblCasePurposeGroup').DataTable({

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
                    targets: 9
                },
                {
                    responsivePriority: 2,
                    targets: 0
                }
                ],

                buttons: [{
                    extend: 'print',
                    title: 'Case Purpose Group Master'
                },
                {
                    extend: 'excelHtml5',
                    title: 'Case Purpose Group Master'
                }
                ]
            });

        });

        $("#btnPrint").click(function() {

            window.print();

        });

        $("#btnExcel").click(function() {

            let table = document.getElementById("tblCasePurposeGroup");

            let html = table.outerHTML;

            let url = 'data:application/vnd.ms-excel,' +
                encodeURIComponent(html);

            let a = document.createElement('a');

            a.href = url;
            a.download = 'CasePurposeGroupMaster.xls';

            a.click();

        });

        var casePurposeGroupModal = new bootstrap.Modal(
            document.getElementById('casePurposeGroupModal')
        );

        // ── Add Case Purpose Group ─────────────────────────────
        $("#btnAddCasePurposeGroup").click(function() {
            $("#CasePurposeGroupMastId").val('');
            $("#CaseCode").val('');
            $("#CasePurposeGroup").val('');
            $("#CasePurposeGroupEng").val('');
            $("#OrderLevel").val('');
            $("#RbId").val('');
            $("#RbClPriority").val('');
            $("#errCaseCode").text('');
            $("#errCasePurposeGroup").text('');
            $("#errCasePurposeGroupEng").text('');
            $("#errOrderLevel").text('');
            $("#errRbId").text('');
            $("#errRbClPriority").text('');
            $("#Cancel").prop("checked", false);
            $("#lblCancel").text("No");
            casePurposeGroupModal.show();
        });



        // ── Edit Case Purpose Group ────────────────────────────
        $(document).on("click", ".edit", function() {
            var id = $(this).data("id");

            $.ajax({
                url: '/CourtMaster/GetCasePurposeGroup',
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

                    $("#CasePurposeGroupMastId").val(data.casePurposeGroupMastId);
                    $("#CaseCode").val(data.caseCode);
                    $("#CasePurposeGroup").val(data.casePurposeGroup);
                    $("#CasePurposeGroupEng").val(data.casePurposeGroupEng);
                    $("#OrderLevel").val(data.orderLevel);
                    $("#RbId").val(data.rbId);
                    $("#RbClPriority").val(data.rbClPriority);
                    $("#Cancel").prop(
                        "checked",
                        data.cancel === "T"
                    );
                    $("#lblCancel").text(
                        data.cancel === "T" ? "Yes" : "No"
                    );
                    $("#errCaseCode").text('');
                    $("#errCasePurposeGroup").text('');
                    $("#errCasePurposeGroupEng").text('');
                    $("#errOrderLevel").text('');
                    $("#errRbId").text('');
                    $("#errRbClPriority").text('');
                    casePurposeGroupModal.show();
                }
            });
        });

        // ── Save Case Purpose Group ─────────────────────────────
        $("#btnSave").click(function() {
            debugger

            var token = $('input[name="__RequestVerificationToken"]').val();
            console.log(token);
            let isValid = true;

            $("#errCaseCode").text('');
            $("#errCasePurposeGroup").text('');
            $("#errCasePurposeGroupEng").text('');
            $("#errOrderLevel").text('');
            $("#errRbId").text('');
            $("#errRbClPriority").text('');

            if ($("#CaseCode").val().trim() === "") {
                $("#errCaseCode").text("Case Code is required");
                isValid = false;
            }

            if ($("#CasePurposeGroup").val().trim() === "") {
                $("#errCasePurposeGroup").text("Case Purpose Group is required");
                isValid = false;
            }

            if ($("#CasePurposeGroupEng").val().trim() === "") {
                $("#errCasePurposeGroupEng").text("English Name is required");
                isValid = false;
            }

            if (!isValid)
                return;


            $.ajax({
                url: '/CourtMaster/SaveCasePurposeGroup',
                type: 'POST',
                headers: {
                    'RequestVerificationToken': token
                },
                data: {
                    CasePurposeGroupMastId: $("#CasePurposeGroupMastId").val(),
                    CaseCode: $("#CaseCode").val(),
                    CasePurposeGroup: $("#CasePurposeGroup").val(),
                    CasePurposeGroupEng: $("#CasePurposeGroupEng").val(),
                    OrderLevel: $("#OrderLevel").val(),
                    RbId: $("#RbId").val(),
                    RbClPriority: $("#RbClPriority").val(),
                    Cancel: $("#Cancel").is(":checked") ? "T" : "F"
                },

                success: function(r) {
                    if (r.success) {
                        casePurposeGroupModal.hide();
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

        // ── Delete Case Purpose Group ──────────────────────────
        $(document).on("click", ".delete", function() {
            var id = $(this).data("id");

            GCMS.confirm("Are you sure want to delete?", function() {
                $.ajax({
                    url: '/CourtMaster/DeleteCasePurposeGroup',
                    type: 'POST',
                    data: {
                        id: id
                    },
                    success: function(r) {
                        if (r.success) {
                            location.reload();
                        }
                    },
                    error: function() {
                        GCMS.alert("Delete Failed");
                    }
                });
            });
        });


    