$(document).ready(function() {
    $('#item-77-1').load('ajax/pagination.php?page=1&type=3');
    $('#item-77-2').load('ajax/pagination.php?page=1&type=4');

    $('#item-77-11').load('ajax/pagination.php?page=1&type=11');
    $('#item-77-12').load('ajax/pagination.php?page=1&type=12');
    $('#item-77-21').load('ajax/pagination.php?page=1&type=21');
    $('#item-77-22').load('ajax/pagination.php?page=1&type=22');

    $('#item-77-01').load('ajax/pagination.php?page=1&type=12');
    $('#item-77-02').load('ajax/pagination.php?page=1&type=11');
    $('#item-77-03').load('ajax/pagination.php?page=1&type=22');
    $('#item-77-04').load('ajax/pagination.php?page=1&type=21');

    var type_02 = $("#type02").val();
    $('#item-77-more_new').load('ajax/pagination.php?page=1&type=' + type_02);

    // more_new
    $('#pagination-more_new a').on("click", function(e) {
        e.preventDefault();
        $('#pagination-more_new a').removeClass('active');
        $(this).addClass('active');
        var value = $(this).attr("id");
        $('#item-77-more_new').load('ajax/pagination.php?page=' + value + '&type=' + type_02);
    });


    // slider ajax
    $('#pagination a').on("click", function(e) {
        var type = $("#type").val();
        e.preventDefault();
        $('#pagination a').removeClass('active');
        $(this).addClass('active');
        var value = $(this).attr("id");
        $('#item-77-' + type).load('ajax/pagination.php?page=' + value + '&type=' + type);
    });

    // index 01
    $('#pagination-1 a').on("click", function(e) {
        e.preventDefault();
        $('#pagination-1 a').removeClass('active');
        $(this).addClass('active');
        var value = $(this).attr("id");
        $('#item-77-1').load('ajax/pagination.php?page=' + value + '&type=3');
    });

    // index 02
    $('#pagination-2 a').on("click", function(e) {
        e.preventDefault();
        $('#pagination-2 a').removeClass('active');
        $(this).addClass('active');
        var value = $(this).attr("id");
        $('#item-77-2').load('ajax/pagination.php?page=' + value + '&type=4');
    });

    // list77 01
    $('#pagination-01 a').on("click", function(e) {
        e.preventDefault();
        $('#pagination-01 a').removeClass('active');
        $(this).addClass('active');
        var value = $(this).attr("id");
        $('#item-77-01').load('ajax/pagination.php?page=' + value + '&type=12');
    });

    // list77 02
    $('#pagination-02 a').on("click", function(e) {
        e.preventDefault();
        $('#pagination-02 a').removeClass('active');
        $(this).addClass('active');
        var value = $(this).attr("id");
        $('#item-77-02').load('ajax/pagination.php?page=' + value + '&type=11');
    });

    // list77 03
    $('#pagination-03 a').on("click", function(e) {
        e.preventDefault();
        $('#pagination-03 a').removeClass('active');
        $(this).addClass('active');
        var value = $(this).attr("id");
        $('#item-77-03').load('ajax/pagination.php?page=' + value + '&type=22');
    });

    // list77 04
    $('#pagination-04 a').on("click", function(e) {
        e.preventDefault();
        $('#pagination-04 a').removeClass('active');
        $(this).addClass('active');
        var value = $(this).attr("id");
        $('#item-77-04').load('ajax/pagination.php?page=' + value + '&type=21');
    });



    $("input:radio").on("click", function() {
        var value = $(this).val();
        var name = $(this).attr('name');

        var res = name.split("ans");
        var val = value.split("/");

        let count = $("input[name=" + name + "]").length;
        for (let index = 0; index < count; index++) {
            if (index == val[0]) {
                $('#oth' + res[1] + '_' + index)
                .removeAttr("disabled")
                .prop("required", true)
                .attr("minlength", "10");
            } else {
                $('#oth' + res[1] + '_' + index).attr("disabled", "disabled");
                $('#oth' + res[1] + '_' + index).prop('required',false);
                $('#oth' + res[1] + '_' + index).val("");
            }

        }

    })


    $('#humannumber').change(function() {
        var value = $(this).val();
        if (!check(value) == true) {
            $(this).val("");
        }
    })
})

function check(value) {
    if (!checkID(value)) {
        Swal.fire({
            icon: 'error',
            title: 'รหัสบัตรประชาชนของท่านผิด',
            text: 'กรุณากรอกใหม่อีกครั้ง !'
        })
        return false;
    } else {
        return true;
    }
}

function checkID(id) {
    //ตัดข้อความ - ออก
    var zid = id;
    var zids = zid.split("-");
    for (var i = 0; i < zids.length; i++) {
        zids[i];
    }
    var pid = zids[0] + zids[1] + zids[2] + zids[3] + zids[4];
    if (pid.length != 13) return false;
    for (i = 0, sum = 0; i < 12; i++)
        sum += parseFloat(pid.charAt(i)) * (13 - i);
    if ((11 - sum % 11) % 10 != parseFloat(pid.charAt(12)))
        return false;
    return true;
}


function autoTab(obj) {
    var pattern = new String("_-____-_____-__-_"); // กำหนดรูปแบบในนี้
    var pattern_ex = new String("-"); // กำหนดสัญลักษณ์หรือเครื่องหมายที่ใช้แบ่งในนี้
    var returnText = new String("");
    var obj_l = obj.value.length;
    var obj_l2 = obj_l - 1;
    for (i = 0; i < pattern.length; i++) {
        if (obj_l2 == i && pattern.charAt(i + 1) == pattern_ex) {
            returnText += obj.value + pattern_ex;
            obj.value = returnText;
        }
    }
    if (obj_l >= pattern.length) {
        obj.value = obj.value.substr(0, pattern.length);
    }
}

function myFunction(x) {
    x.classList.toggle("change");
}