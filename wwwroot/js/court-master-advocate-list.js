// @ts-nocheck
        // ── Init ─────────────────────────────────────────────
        $(document).ready(function() {

            $('#tblAdvocate').DataTable({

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
                    targets: 8
                },
                {
                    responsivePriority: 2,
                    targets: 0
                }
                ],

                buttons: [{
                    extend: 'print',
                    title: 'Advocate Master'
                },
                {
                    extend: 'excelHtml5',
                    title: 'Advocate Master'
                }
                ]
            });

        });
        $("#btnPrint").click(function() {

            window.print();

        });

        $("#btnExcel").click(function() {

            let table = document.getElementById("tblAdvocate");

            let html = table.outerHTML;

            let url = 'data:application/vnd.ms-excel,' +
                encodeURIComponent(html);

            let a = document.createElement('a');

            a.href = url;
            a.download = 'AdvocateMaster.xls';

            a.click();

        });

        var advocateModal = new bootstrap.Modal(
            document.getElementById('advocateModal')
        );

        // ── Dynamic Row Helpers ─────────────────────────────
        function renumberRows(tableSelector) {
            $(tableSelector + " tbody tr").each(function(idx) {
                $(this).find(".row-sno").text(idx + 1);
            });
        }

        function resetDeptRows() {
            var firstRow = $("#tblDepartmentRows tbody tr:first").clone();
            firstRow.find("select").val("");
            firstRow.find("input.row-select").prop("checked", false);
            $("#tblDepartmentRows tbody").html(firstRow);
            renumberRows("#tblDepartmentRows");
        }

        function resetCourtRows() {
            var firstRow = $("#tblCourtRows tbody tr:first").clone();
            firstRow.find("select").val("");
            firstRow.find("input.row-select").prop("checked", false);
            $("#tblCourtRows tbody").html(firstRow);
            renumberRows("#tblCourtRows");
        }

        // ── Add Department Row ──────────────────────────────
        $("#btnAddDeptRow").click(function() {
            var newRow = $("#tblDepartmentRows tbody tr:first").clone();
            newRow.find("select").val("");
            newRow.find("input.row-select").prop("checked", false);
            $("#tblDepartmentRows tbody").append(newRow);
            renumberRows("#tblDepartmentRows");
        });

        // ── Delete Selected Department Row(s) ───────────────
        $("#btnDeleteDeptRow").click(function() {
            $("#tblDepartmentRows tbody tr").each(function() {
                if ($(this).find(".row-select").is(":checked")) {
                    $(this).remove();
                }
            });
            if ($("#tblDepartmentRows tbody tr").length === 0) {
                resetDeptRows();
            } else {
                renumberRows("#tblDepartmentRows");
            }
        });

        // ── Add Court Row ────────────────────────────────────
        $("#btnAddCourtRow").click(function() {
            var newRow = $("#tblCourtRows tbody tr:first").clone();
            newRow.find("select").val("");
            newRow.find("input.row-select").prop("checked", false);
            $("#tblCourtRows tbody").append(newRow);
            renumberRows("#tblCourtRows");
        });

        // ── Delete Selected Court Row(s) ────────────────────
        $("#btnDeleteCourtRow").click(function() {
            $("#tblCourtRows tbody tr").each(function() {
                if ($(this).find(".row-select").is(":checked")) {
                    $(this).remove();
                }
            });
            if ($("#tblCourtRows tbody tr").length === 0) {
                resetCourtRows();
            } else {
                renumberRows("#tblCourtRows");
            }
        });

        // ── Add Advocate ─────────────────────────────────────
        $("#btnAddAdvocate").click(function() {
            $("#MastRcsatAdvocateId").val('');
            $("#AdvName").val('');
            $("#AdvNameHi").val('');
            $("#BarCouncilNo").val('');
            $("#AdvEmail").val('');
            $("#AdvMobile").val('');
            $("#errAdvName").text('');
            $("#errAdvNameHi").text('');
            $("#InActive").prop("checked", false);
            resetDeptRows();
            resetCourtRows();
            advocateModal.show();
        });

        

        // ── Edit Advocate ────────────────────────────────────
        $(document).on("click", ".edit", function() {
            var id = $(this).data("id");

            $.ajax({
                url: '/CourtMaster/GetAdvocate',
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

                    $("#MastRcsatAdvocateId").val(data.mastRcsatAdvocateId);
                    $("#AdvName").val(data.advName);
                    $("#AdvNameHi").val(data.advNameHi);
                    $("#BarCouncilNo").val(data.barCouncilNo);
                    $("#AdvEmail").val(data.advEmail);
                    $("#AdvMobile").val(data.advMobile);
                    $("#InActive").prop(
                        "checked",
                        data.inActive === "1"
                    );
                    $("#errAdvName").text('');
                    $("#errAdvNameHi").text('');

                    // Department rows
                    resetDeptRows();
                    if (data.departmentIds) {
                        var deptIds = data.departmentIds.split(',');
                        $("#tblDepartmentRows tbody tr:first select").val(deptIds[0]);
                        for (var i = 1; i < deptIds.length; i++) {
                            var newRow = $("#tblDepartmentRows tbody tr:first").clone();
                            newRow.find("select").val(deptIds[i]);
                            newRow.find("input.row-select").prop("checked", false);
                            $("#tblDepartmentRows tbody").append(newRow);
                        }
                        renumberRows("#tblDepartmentRows");
                    }

                    // Court rows
                    resetCourtRows();
                    if (data.courtIds) {
                        var courtIds = data.courtIds.split(',');
                        $("#tblCourtRows tbody tr:first select").val(courtIds[0]);
                        for (var i = 1; i < courtIds.length; i++) {
                            var newRow = $("#tblCourtRows tbody tr:first").clone();
                            newRow.find("select").val(courtIds[i]);
                            newRow.find("input.row-select").prop("checked", false);
                            $("#tblCourtRows tbody").append(newRow);
                        }
                        renumberRows("#tblCourtRows");
                    }

                    advocateModal.show();
                }
            });
        });

        // ── Save Advocate ────────────────────────────────────
        $("#btnSave").click(function() {

            var token = $('input[name="__RequestVerificationToken"]').val();
            let isValid = true;

            $("#errAdvName").text('');
            $("#errAdvNameHi").text('');

            if ($("#AdvName").val().trim() === "") {
                $("#errAdvName").text("Name (In English) is required");
                isValid = false;
            }

            if ($("#AdvNameHi").val().trim() === "") {
                $("#errAdvNameHi").text("Name (In Hindi) is required");
                isValid = false;
            }

            if (!isValid)
                return;

            // Collect Department IDs
            var deptIds = [];
            $("#tblDepartmentRows tbody select").each(function() {
                if ($(this).val()) deptIds.push($(this).val());
            });

            // Collect Court IDs
            var courtIds = [];
            $("#tblCourtRows tbody select").each(function() {
                if ($(this).val()) courtIds.push($(this).val());
            });

            
            $.ajax({
                url: '/CourtMaster/SaveAdvocate',
                type: 'POST',
                headers: {
                    RequestVerificationToken: token
                },
                data: {
                    MastRcsatAdvocateId: $("#MastRcsatAdvocateId").val() || 0,
                    AdvName: $("#AdvName").val(),
                    AdvNameHi: $("#AdvNameHi").val(),
                    BarCouncilNo: $("#BarCouncilNo").val(),
                    AdvEmail: $("#AdvEmail").val(),
                    AdvMobile: $("#AdvMobile").val(),
                    InActive: $("#InActive").is(":checked") ? "1" : "0",
                    DepartmentIds: deptIds.join(','),
                    CourtIds: courtIds.join(',')
                },

                success: function(r) {
                    if (r.success) {
                        advocateModal.hide();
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

    